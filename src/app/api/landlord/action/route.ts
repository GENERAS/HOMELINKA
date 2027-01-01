import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { availabilityEvents, listings, users } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import {
  authorizeListingAction,
  type RepresentativePermission,
} from "@/lib/landlord-auth";
import { AVAILABILITY_CONFIRMATION_DAYS } from "@/lib/landlord";
import { getSeekerPhone } from "@/lib/seeker-session";

const ACTIONS: Record<
  string,
  {
    permission: RepresentativePermission;
    allowedFrom: string[];
    next: "available" | "rented" | "temporarily_unavailable" | "archived" | "draft";
    event: string;
  }
> = {
  confirm: {
    permission: "properties.availability",
    allowedFrom: [
      "available",
      "expired",
      "confirmation_required",
      "temporarily_unavailable",
    ],
    next: "available",
    event: "availability_confirmed",
  },
  vacant: {
    permission: "properties.rented",
    allowedFrom: ["rented"],
    next: "available",
    event: "marked_vacant",
  },
  rented: {
    permission: "properties.rented",
    allowedFrom: [
      "available",
      "confirmation_required",
      "expired",
      "temporarily_unavailable",
    ],
    next: "rented",
    event: "marked_rented",
  },
  pause: {
    permission: "properties.pause",
    allowedFrom: ["available", "confirmation_required"],
    next: "temporarily_unavailable",
    event: "paused",
  },
  resume: {
    permission: "properties.availability",
    allowedFrom: ["temporarily_unavailable", "confirmation_required", "expired"],
    next: "available",
    event: "resumed",
  },
  renew: {
    permission: "properties.renew",
    allowedFrom: [
      "available",
      "expired",
      "temporarily_unavailable",
      "confirmation_required",
    ],
    next: "available",
    event: "renewed",
  },
  archive: {
    permission: "properties.edit",
    allowedFrom: [
      "available",
      "expired",
      "confirmation_required",
      "temporarily_unavailable",
      "rejected",
      "draft",
    ],
    next: "archived",
    event: "archived",
  },
  unarchive: {
    permission: "properties.edit",
    allowedFrom: ["archived"],
    next: "draft",
    event: "unarchived",
  },
};

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { listingId?: string; action?: string; note?: string; confirm?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const listingId = String(body.listingId ?? "");
  const action = String(body.action ?? "");
  const definition = ACTIONS[action];
  if (!listingId || !definition) {
    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  }

  if (action === "archive" && body.confirm !== true) {
    return NextResponse.json({ error: "confirmation_required" }, { status: 400 });
  }

  const auth = await authorizeListingAction(
    phone,
    listingId,
    definition.permission,
  );
  if (!auth.allowed || !auth.listing) {
    return NextResponse.json(
      { error: auth.reason === "not_found" ? "not_found" : "forbidden" },
      { status: auth.reason === "not_found" ? 404 : 403 },
    );
  }
  if (!definition.allowedFrom.includes(auth.listing.status)) {
    if (
      auth.listing.status === "pending" ||
      auth.listing.status === "under_review" ||
      auth.listing.status === "rejected" ||
      auth.listing.status === "suspended" ||
      auth.listing.status === "requires_correction" ||
      auth.listing.status === "draft"
    ) {
      return NextResponse.json(
        { error: "invalid_status_transition" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "invalid_status_transition" },
      { status: 409 },
    );
  }

  const actor = await db.query.users.findFirst({
    where: eq(users.phoneNumber, phone),
    columns: { id: true },
  });

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + AVAILABILITY_CONFIRMATION_DAYS * 24 * 60 * 60 * 1000,
  );
  const nextStatus = definition.next;
  const resetAvailability =
    nextStatus === "available"
      ? {
          lastVerifiedAt: now,
          vacancyReminderAt: null,
          expiresAt,
        }
      : {};

  await db
    .update(listings)
    .set({
      status: nextStatus,
      ...(nextStatus === "rented" ? { rentedAt: now } : {}),
      ...(action === "vacant" ? { rentedAt: null } : {}),
      ...(nextStatus === "archived" ? { archivedAt: now } : { archivedAt: null }),
      ...resetAvailability,
    })
    .where(eq(listings.id, listingId));

  await db.insert(availabilityEvents).values({
    listingId,
    actorUserId: actor?.id ?? null,
    event: definition.event,
    previousStatus: auth.listing.status,
    newStatus: nextStatus,
    note: String(body.note ?? "").slice(0, 300) || null,
  });

  await writeAudit({
    actor: `landlord:${phone}`,
    action: `landlord.${action}`,
    entityType: "listing",
    entityId: listingId,
    metadata: {
      previousStatus: auth.listing.status,
      newStatus: nextStatus,
      isOwner: auth.isOwner,
      membershipId: auth.membershipId,
    },
  });

  return NextResponse.json({
    ok: true,
    status: nextStatus,
    expiresAt: nextStatus === "available" ? expiresAt.toISOString() : null,
  });
}
