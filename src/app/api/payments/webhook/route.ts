import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listings, notifications, unlocks } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import {
  isFailedStatus,
  isSuccessfulStatus,
  verifyPaymentSignature,
} from "@/lib/payments";
import { completeBillingTransaction, failBillingTransaction } from "@/lib/billing/payments";
import { getBillingTransactionByReference } from "@/lib/billing/service";

export async function POST(req: Request) {
  const raw = await req.text();
  const signature =
    req.headers.get("x-inzu-signature") ??
    req.headers.get("x-payments-signature");

  if (!verifyPaymentSignature(raw, signature)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }

  let event: {
    reference?: string;
    status?: string;
    reason?: string;
    providerReference?: string;
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const reference = String(event.reference ?? "");
  const status = String(event.status ?? "");
  if (!reference || !status) {
    return NextResponse.json({ error: "invalid_event" }, { status: 400 });
  }

  const billingTx = await getBillingTransactionByReference(reference);
  if (billingTx) {
    if (billingTx.status === "completed") return NextResponse.json({ ok: true, alreadyCompleted: true });
    if (isSuccessfulStatus(status)) {
      const result = await completeBillingTransaction(reference, { providerReference: event.providerReference ?? null, providerStatus: status });
      return NextResponse.json({ ok: true, completed: result.ok, alreadyCompleted: result.ok ? result.already : false });
    }
    if (isFailedStatus(status)) {
      await failBillingTransaction(reference, String(event.reason ?? status), status);
      return NextResponse.json({ ok: true, failed: true });
    }
    return NextResponse.json({ ok: true, ignored: true });
  }

  const unlock = await db.query.unlocks.findFirst({
    where: eq(unlocks.gatewayReference, reference),
    columns: { id: true, status: true, listingId: true, seekerPhone: true },
  });
  if (!unlock) {
    return NextResponse.json({ ok: true, ignored: true });
  }
  if (unlock.status === "completed") {
    return NextResponse.json({ ok: true, alreadyCompleted: true });
  }

  if (isSuccessfulStatus(status)) {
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
      return NextResponse.json({ ok: true, alreadyCompleted: true });
    }

    await writeAudit({
      actor: "payment-webhook",
      action: "unlock.payment_completed",
      entityType: "listing",
      entityId: unlock.listingId,
      metadata: {
        reference,
        providerReference: event.providerReference ?? null,
        seekerPhone: unlock.seekerPhone,
      },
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
    return NextResponse.json({ ok: true, completed: true });
  }

  if (isFailedStatus(status)) {
    const failed = await db
      .update(unlocks)
      .set({
        status: "failed",
        failureReason: String(event.reason ?? status).slice(0, 300),
        updatedAt: new Date(),
      })
      .where(and(eq(unlocks.id, unlock.id), eq(unlocks.status, "pending")))
      .returning({ id: unlocks.id });
    if (failed.length === 0) {
      return NextResponse.json({ ok: true, alreadyResolved: true });
    }

    await writeAudit({
      actor: "payment-webhook",
      action: "unlock.payment_failed",
      entityType: "listing",
      entityId: unlock.listingId,
      metadata: { reference, status, reason: event.reason ?? null },
    });
    return NextResponse.json({ ok: true, failed: true });
  }

  return NextResponse.json({ ok: true, ignored: true });
}
