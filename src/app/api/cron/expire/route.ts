import { and, eq, gte, inArray, isNull, lt, lte } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  availabilityEvents,
  landlordOrganizations,
  landlordSubscriptionEvents,
  landlordSubscriptions,
  listings,
  notifications,
  promotionCampaigns,
  users,
} from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import {
  LISTING_TTL_HOURS,
  RENTED_VISIBLE_HOURS,
  VACANCY_REMINDER_HOURS,
} from "@/lib/constants";
import { sendSms } from "@/lib/notify";
import { getSiteUrl } from "@/lib/site";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  const provided = bearer || req.headers.get("x-cron-secret") || "";
  return provided === secret;
}

export async function runExpire() {
  const now = new Date();
  const rentedCutoff = new Date(
    now.getTime() - RENTED_VISIBLE_HOURS * 60 * 60 * 1000,
  );
  const reminderCutoff = new Date(
    now.getTime() + VACANCY_REMINDER_HOURS * 60 * 60 * 1000,
  );

  const dueForReminder = await db
    .select({
      id: listings.id,
      title: listings.title,
      landlordPhone: listings.landlordPhone,
      manageToken: listings.manageToken,
    })
    .from(listings)
    .where(
      and(
        eq(listings.status, "available"),
        isNull(listings.vacancyReminderAt),
        gte(listings.expiresAt, now),
        lte(listings.expiresAt, reminderCutoff),
      ),
    );

  if (dueForReminder.length > 0) {
    await db
      .update(listings)
      .set({ vacancyReminderAt: now })
      .where(
        inArray(
          listings.id,
          dueForReminder.map((listing) => listing.id),
        ),
      );
  }

  await Promise.all(
    dueForReminder.map((listing) =>
      sendSms(
        listing.landlordPhone,
        `HomeLinka: is "${listing.title}" still vacant? Confirm to keep it live or mark it rented: ${getSiteUrl()}/manage/${listing.manageToken}`,
      ),
    ),
  );

  const dueForConfirmation = await db
    .select({
      id: listings.id,
      title: listings.title,
      landlordPhone: listings.landlordPhone,
      landlordUserId: listings.landlordUserId,
    })
    .from(listings)
    .where(
      and(eq(listings.status, "available"), lt(listings.expiresAt, now)),
    );

  if (dueForConfirmation.length > 0) {
    await db
      .update(listings)
      .set({ status: "confirmation_required" })
      .where(
        inArray(
          listings.id,
          dueForConfirmation.map((listing) => listing.id),
        ),
      );
    await Promise.all(
      dueForConfirmation.flatMap((listing) => [
        db.insert(availabilityEvents).values({
          listingId: listing.id,
          event: "confirmation_required",
          previousStatus: "available",
          newStatus: "confirmation_required",
          note: "Availability confirmation window elapsed.",
        }),
        db.insert(notifications).values({
          userId: listing.landlordUserId,
          phoneNumber: listing.landlordPhone,
          type: "listing_confirmation_required",
          title: "Confirm your listing is still available",
          body: `${listing.title} needs an availability confirmation to stay live.`,
        }),
      ]),
    );
  }

  const rentedHidden = await db
    .update(listings)
    .set({ status: "expired" })
    .where(
      and(eq(listings.status, "rented"), lt(listings.rentedAt, rentedCutoff)),
    )
    .returning({ id: listings.id });

  const dueSubscriptions = await db
    .select({
      id: landlordSubscriptions.id,
      organizationId: landlordSubscriptions.organizationId,
      productKey: landlordSubscriptions.productKey,
      status: landlordSubscriptions.status,
      currentPeriodEnd: landlordSubscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: landlordSubscriptions.cancelAtPeriodEnd,
      cancelledAt: landlordSubscriptions.cancelledAt,
      lastTransactionId: landlordSubscriptions.lastTransactionId,
      billingInterval: landlordSubscriptions.billingInterval,
      currentPeriodStart: landlordSubscriptions.currentPeriodStart,
      metadata: landlordSubscriptions.metadata,
      ownerUserId: landlordOrganizations.ownerUserId,
      ownerPhone: users.phoneNumber,
    })
    .from(landlordSubscriptions)
    .innerJoin(
      landlordOrganizations,
      eq(landlordOrganizations.id, landlordSubscriptions.organizationId),
    )
    .innerJoin(users, eq(users.id, landlordOrganizations.ownerUserId))
    .where(
      and(
        inArray(landlordSubscriptions.status, [
          "active",
          "trialing",
          "past_due",
          "cancelled_pending",
        ]),
        lte(landlordSubscriptions.currentPeriodEnd, now),
      ),
    );

  let subscriptionsCancelled = 0;
  let subscriptionsExpired = 0;
  for (const sub of dueSubscriptions) {
    const isCancel =
      sub.status === "cancelled_pending" ||
      (sub.cancelAtPeriodEnd === true &&
        sub.currentPeriodEnd != null &&
        sub.currentPeriodEnd <= now);
    const newStatus = isCancel ? "cancelled" : "expired";
    const action = isCancel ? "cancelled" : "expired";
    const type = isCancel ? "subscription_cancelled" : "subscription_expired";
    const updated = await db
      .update(landlordSubscriptions)
      .set({
        status: newStatus,
        cancelledAt: isCancel ? now : sub.cancelledAt,
        updatedAt: now,
      })
      .where(
        and(
          eq(landlordSubscriptions.id, sub.id),
          inArray(landlordSubscriptions.status, [
            "active",
            "trialing",
            "past_due",
            "cancelled_pending",
          ]),
          lte(landlordSubscriptions.currentPeriodEnd, now),
        ),
      )
      .returning({ id: landlordSubscriptions.id });
    if (updated.length === 0) continue;
    if (isCancel) subscriptionsCancelled += 1;
    else subscriptionsExpired += 1;
    await db.insert(landlordSubscriptionEvents).values({
      subscriptionId: sub.id,
      actorUserId: null,
      action,
      previousStatus: sub.status,
      newStatus,
      metadata: JSON.stringify({
        reason: "current_period_end_elapsed",
        source: "cron",
        currentPeriodEnd: sub.currentPeriodEnd
          ? sub.currentPeriodEnd.toISOString()
          : null,
      }),
    });
    await db.insert(notifications).values({
      userId: sub.ownerUserId,
      phoneNumber: sub.ownerPhone,
      type,
      title: "Subscription ended",
      body: `Your ${sub.productKey} subscription ended${sub.currentPeriodEnd ? ` on ${sub.currentPeriodEnd.toISOString().slice(0, 10)}` : ""}.`,
      href: "/landlord/billing",
    });
    await writeAudit({
      actor: "cron",
      action: `billing.subscription_${action}`,
      entityType: "landlord_subscription",
      entityId: sub.id,
      reason: "current_period end elapsed",
      previousValue: { status: sub.status },
      newValue: { status: newStatus },
      metadata: {
        organizationId: sub.organizationId,
        productKey: sub.productKey,
        source: "cron",
      },
    });
  }

  const duePromotions = await db
    .select({
      id: promotionCampaigns.id,
      listingId: promotionCampaigns.listingId,
      organizationId: promotionCampaigns.organizationId,
      productKey: promotionCampaigns.productKey,
      endsAt: promotionCampaigns.endsAt,
      createdByUserId: promotionCampaigns.createdByUserId,
    })
    .from(promotionCampaigns)
    .where(
      and(
        eq(promotionCampaigns.status, "active"),
        lte(promotionCampaigns.endsAt, now),
      ),
    );

  let promotionsExpired = 0;
  for (const promo of duePromotions) {
    const updated = await db
      .update(promotionCampaigns)
      .set({ status: "expired", updatedAt: now })
      .where(
        and(
          eq(promotionCampaigns.id, promo.id),
          eq(promotionCampaigns.status, "active"),
        ),
      )
      .returning({ id: promotionCampaigns.id });
    if (updated.length === 0) continue;
    promotionsExpired += 1;
    if (promo.createdByUserId) {
      await db.insert(notifications).values({
        userId: promo.createdByUserId,
        phoneNumber: null,
        type: "promotion_expired",
        title: "Promotion ended",
        body: `Your ${promo.productKey} promotion ended.`,
        listingId: promo.listingId,
        href: `/listings/${promo.listingId}`,
      });
    }
    await writeAudit({
      actor: "cron",
      action: "billing.promotion_expired",
      entityType: "promotion_campaign",
      entityId: promo.id,
      reason: "campaign end time elapsed",
      previousValue: { status: "active", endsAt: promo.endsAt?.toISOString() ?? null },
      newValue: { status: "expired" },
      metadata: {
        listingId: promo.listingId,
        organizationId: promo.organizationId,
        productKey: promo.productKey,
        source: "cron",
      },
    });
  }

  return NextResponse.json({
    ok: true,
    reminders: dueForReminder.length,
    confirmationRequired: dueForConfirmation.length,
    rentedHidden: rentedHidden.length,
    subscriptionsExpired,
    subscriptionsCancelled,
    promotionsExpired,
    ttlHours: LISTING_TTL_HOURS,
  });
}

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return runExpire();
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return runExpire();
}

