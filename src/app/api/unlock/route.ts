import { and, eq, gt, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { billingTransactions, contactCreditLedgers, listings, seekers, unlocks } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { UNLOCK_PRICE_RWF } from "@/lib/constants";
import { verifyContactToken } from "@/lib/otp";
import {
  initiatePayment,
  newPaymentReference,
  PaymentNotConfiguredError,
} from "@/lib/payments";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";
import { getSeekerSession } from "@/lib/seeker-session";
import { createBillingTransaction } from "@/lib/billing/service";

export async function POST(req: Request) {
  let payload: {
    listingId?: string;
    phone?: string;
    verificationToken?: string;
    paymentMethod?: string;
  };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const listingId = String(payload.listingId ?? "");
  const paymentMethod =
    payload.paymentMethod === "airtel_money" ? "airtel_money" : "mtn_momo";
  const requestedPhone = normalizePhone(String(payload.phone ?? ""));

  const session = await getSeekerSession();
  const sessionPhone = session?.channel === "phone" ? session.value : null;
  let phone = sessionPhone;

  if (phone) {
    if (requestedPhone && requestedPhone !== phone) {
      return NextResponse.json({ error: "phone_mismatch" }, { status: 403 });
    }
  } else if (session?.channel === "email") {
    // Email-verified session is allowed, but mobile-money unlock is phone-keyed.
    if (!isRwandanPhone(requestedPhone)) {
      return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
    }
    phone = requestedPhone;
  } else {
    const identity = verifyContactToken(payload.verificationToken);
    if (!identity) {
      return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
    }
    if (identity.channel === "phone") {
      phone = identity.value;
      if (requestedPhone && requestedPhone !== phone) {
        return NextResponse.json({ error: "phone_mismatch" }, { status: 403 });
      }
    } else {
      if (!isRwandanPhone(requestedPhone)) {
        return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
      }
      phone = requestedPhone;
    }
  }

  if (!listingId || !isRwandanPhone(phone)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  await db.insert(seekers).values({ phoneNumber: phone }).onConflictDoNothing();
  const seeker = await db.query.seekers.findFirst({
    where: eq(seekers.phoneNumber, phone),
  });
  if (seeker?.isBlocked) {
    return NextResponse.json({ error: "blocked" }, { status: 403 });
  }

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
    columns: {
      id: true,
      status: true,
      landlordName: true,
      landlordPhone: true,
      hiddenDirections: true,
    },
  });
  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (listing.status !== "available") {
    return NextResponse.json(
      { error: "not_available", status: listing.status },
      { status: 409 },
    );
  }

  const contact = {
    landlordName: listing.landlordName,
    landlordPhone: listing.landlordPhone,
    directions: listing.hiddenDirections,
  };

  const existing = await db.query.unlocks.findFirst({
    where: and(
      eq(unlocks.seekerPhone, phone),
      eq(unlocks.listingId, listingId),
      eq(unlocks.status, "completed"),
    ),
    columns: { id: true },
  });
  if (existing) {
    return NextResponse.json({
      unlocked: true,
      reused: true,
      freeCredits: seeker?.freeUnlockCredits ?? 0,
      contact,
    });
  }

  let freeCredits = seeker?.freeUnlockCredits ?? 0;
  if (freeCredits > 0) {
    const updated = await db
      .update(seekers)
      .set({ freeUnlockCredits: sql`${seekers.freeUnlockCredits} - 1` })
      .where(
        and(
          eq(seekers.phoneNumber, phone),
          gt(seekers.freeUnlockCredits, 0),
        ),
      )
      .returning({ credits: seekers.freeUnlockCredits });

    if (updated.length > 0) {
      const [unlockRow] = await db.insert(unlocks).values({
        seekerPhone: phone,
        listingId,
        amountRwf: 0,
        paymentMethod: "free_credit",
        status: "completed",
        paidAt: new Date(),
        productKey: "contact_credit",
      }).returning({ id: unlocks.id });
      await db.insert(contactCreditLedgers).values({
        seekerPhone: phone,
        delta: -1,
        balanceAfter: updated[0].credits,
        reason: "unlock_consumed",
        unlockId: unlockRow?.id ?? null,
        metadata: JSON.stringify({ listingId }),
      });
      await writeAudit({
        actor: `seeker:${phone}`,
        action: "unlock.free_credit",
        entityType: "listing",
        entityId: listingId,
      });
      return NextResponse.json({
        unlocked: true,
        usedCredit: true,
        freeCredits: updated[0].credits,
        contact,
      });
    }
  }

  freeCredits = 0;

  const pending = await db.query.unlocks.findFirst({
    where: and(
      eq(unlocks.seekerPhone, phone),
      eq(unlocks.listingId, listingId),
      eq(unlocks.status, "pending"),
      gt(unlocks.createdAt, new Date(Date.now() - 15 * 60 * 1000)),
    ),
    columns: {
      id: true,
      gatewayReference: true,
      paymentMethod: true,
      amountRwf: true,
    },
    orderBy: (table, { desc }) => [desc(table.createdAt)],
  });

  if (pending?.gatewayReference) {
    return NextResponse.json({
      pending: true,
      reference: pending.gatewayReference,
      amountRwf: pending.amountRwf,
      paymentMethod: pending.paymentMethod,
      freeCredits,
    });
  }

  const reference = newPaymentReference();
  const tx = await createBillingTransaction({
    reference,
    seekerPhone: phone,
    productKey: "unlock_single",
    purpose: "contact_unlock",
    amountRwf: UNLOCK_PRICE_RWF,
    paymentMethod,
    metadata: { listingId },
  });
  await db.insert(unlocks).values({
    seekerPhone: phone,
    listingId,
    amountRwf: UNLOCK_PRICE_RWF,
    paymentMethod,
    gatewayReference: reference,
    transactionId: tx.id,
    productKey: "unlock_single",
    status: "pending",
  });

  let initiation;
  try {
    initiation = await initiatePayment({
      reference,
      phone,
      amountRwf: UNLOCK_PRICE_RWF,
      paymentMethod,
      description: `HomeLinka contact unlock for listing ${listingId}`,
      listingId,
    });
  } catch (error) {
    const reason =
      error instanceof PaymentNotConfiguredError
        ? "payments_not_configured"
        : "payment_provider_failed";
    await db
      .update(unlocks)
      .set({
        status: "failed",
        failureReason: reason,
        updatedAt: new Date(),
      })
      .where(eq(unlocks.gatewayReference, reference));
    await db.update(billingTransactions).set({ status: "failed", failureReason: reason, updatedAt: new Date() }).where(eq(billingTransactions.reference, reference));
    if (error instanceof PaymentNotConfiguredError) {
      return NextResponse.json(
        { error: "payments_not_configured" },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "payment_provider_failed" },
      { status: 502 },
    );
  }

  await writeAudit({
    actor: `seeker:${phone}`,
    action: "unlock.payment_started",
    entityType: "listing",
    entityId: listingId,
    metadata: {
      reference,
      mode: initiation.mode,
      amountRwf: UNLOCK_PRICE_RWF,
      paymentMethod,
    },
  });

  return NextResponse.json({
    pending: true,
    reference,
    amountRwf: UNLOCK_PRICE_RWF,
    paymentMethod,
    mock: initiation.mode === "mock",
    freeCredits,
  });
}
