import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listings, notifications, unlocks } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { paymentMode } from "@/lib/payments";
import { completeBillingTransaction } from "@/lib/billing/payments";
import { getBillingTransactionByReference } from "@/lib/billing/service";

export async function POST(req: Request) {
  if (paymentMode() !== "mock") {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: { reference?: string; key?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (process.env.NODE_ENV === "production") {
    const expected = process.env.MOCK_PAYMENT_KEY;
    if (!expected || body.key !== expected) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  }

  const reference = String(body.reference ?? "");
  if (!reference) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const tx = await getBillingTransactionByReference(reference);
  if (tx) {
    const result = await completeBillingTransaction(reference, { providerStatus: "mock_completed", providerReference: `mock:${reference}` });
    return NextResponse.json({ completed: result.ok, alreadyCompleted: result.ok ? result.already : false });
  }

  const unlock = await db.query.unlocks.findFirst({
    where: eq(unlocks.gatewayReference, reference),
    columns: { id: true, status: true, listingId: true, seekerPhone: true },
  });
  if (!unlock) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (unlock.status === "completed") {
    return NextResponse.json({ completed: true, alreadyCompleted: true });
  }

  const completed = await db
    .update(unlocks)
    .set({
      status: "completed",
      paidAt: new Date(),
      updatedAt: new Date(),
      failureReason: null,
    })
    .where(and(eq(unlocks.id, unlock.id), eq(unlocks.status, "pending")))
    .returning({ id: unlocks.id });
  if (completed.length === 0) {
    return NextResponse.json({ completed: true, alreadyCompleted: true });
  }

  await writeAudit({
    actor: `seeker:${unlock.seekerPhone}`,
    action: "unlock.mock_payment_completed",
    entityType: "listing",
    entityId: unlock.listingId,
    metadata: { reference },
  });

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, unlock.listingId),
    columns: { title: true },
  });
  await db.insert(notifications).values({
    phoneNumber: unlock.seekerPhone,
    type: "unlock_completed",
    title: "Contact unlocked",
    body: `You can now contact the landlord about ${listing?.title ?? "this property"}.`,
    listingId: unlock.listingId,
    href: `/listings/${unlock.listingId}`,
  });

  return NextResponse.json({ completed: true });
}
