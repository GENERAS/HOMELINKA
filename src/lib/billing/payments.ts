import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { billingTransactions, contactCreditLedgers, landlordSubscriptionEvents, landlordSubscriptions, notifications, promotionCampaigns, serviceOrderEvents, serviceOrders, unlocks } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getPricingProductByKey, recordContactCreditPurchase } from "./service";

function now() { return new Date(); }

export async function completeBillingTransaction(reference: string, meta?: { providerReference?: string | null; providerStatus?: string | null }) {
  const tx = await db.query.billingTransactions.findFirst({ where: eq(billingTransactions.reference, reference) });
  if (!tx) return { ok: false as const, reason: "not_found" as const };
  if (tx.status === "completed") return { ok: true as const, already: true, tx };
  if (tx.status !== "pending") return { ok: false as const, reason: "not_pending" as const, tx };

  const [updated] = await db.update(billingTransactions).set({
    status: "completed",
    providerReference: meta?.providerReference ?? tx.providerReference,
    providerStatus: meta?.providerStatus ?? "completed",
    failureReason: null,
    paidAt: now(),
    updatedAt: now(),
  }).where(and(eq(billingTransactions.id, tx.id), eq(billingTransactions.status, "pending"))).returning();
  if (!updated) {
    const latest = await db.query.billingTransactions.findFirst({ where: eq(billingTransactions.id, tx.id) });
    return { ok: true as const, already: latest?.status === "completed", tx: latest ?? tx };
  }

  await applyFulfillment(updated);
  await writeAudit({
    actor: "billing",
    action: "billing.completed",
    entityType: "billing_transaction",
    entityId: updated.id,
    metadata: { reference, purpose: updated.purpose, productKey: updated.productKey, amountRwf: updated.amountRwf },
  });
  return { ok: true as const, already: false, tx: updated };
}

export async function failBillingTransaction(reference: string, reason: string, providerStatus?: string | null) {
  const tx = await db.query.billingTransactions.findFirst({ where: eq(billingTransactions.reference, reference) });
  if (!tx || tx.status !== "pending") return null;
  const [updated] = await db.update(billingTransactions).set({
    status: "failed",
    failureReason: reason.slice(0, 300),
    providerStatus: providerStatus ?? "failed",
    updatedAt: now(),
  }).where(and(eq(billingTransactions.id, tx.id), eq(billingTransactions.status, "pending"))).returning();

  if (updated) {
    if (updated.purpose === "contact_unlock") {
      await db.update(unlocks).set({ status: "failed", failureReason: reason.slice(0, 300), updatedAt: now() }).where(and(eq(unlocks.gatewayReference, reference), eq(unlocks.status, "pending")));
    }
    await writeAudit({ actor: "billing", action: "billing.failed", entityType: "billing_transaction", entityId: updated.id, metadata: { reference, reason, purpose: updated.purpose } });
  }
  return updated ?? null;
}

async function applyFulfillment(tx: typeof billingTransactions.$inferSelect) {
  const meta = safeJson(tx.metadata);
  if (tx.purpose === "contact_unlock") {
    const unlock = await db.query.unlocks.findFirst({ where: eq(unlocks.gatewayReference, tx.reference) });
    if (unlock && unlock.status !== "completed") {
      await db.update(unlocks).set({ status: "completed", paidAt: now(), updatedAt: now(), failureReason: null, transactionId: tx.id, productKey: tx.productKey ?? "unlock_single" }).where(and(eq(unlocks.id, unlock.id), eq(unlocks.status, "pending")));
    }
    if (unlock) {
      await db.insert(notifications).values({
        phoneNumber: unlock.seekerPhone,
        type: "unlock_completed",
        title: "Contact unlocked",
        body: "You can now contact the landlord for this property.",
        listingId: unlock.listingId,
        href: `/listings/${unlock.listingId}`,
      });
    }
    return;
  }

  if (tx.purpose === "unlock_bundle") {
    const product = tx.productKey ? await getPricingProductByKey(tx.productKey) : null;
    const credits = product?.creditAmount ?? Number(meta.credits ?? 0);
    if (credits > 0 && tx.seekerPhone) {
      // idempotency: ledger row for this transaction?
      const existing = await db.query.contactCreditLedgers.findFirst({ where: eq(contactCreditLedgers.transactionId, tx.id) });
      if (!existing) {
        await recordContactCreditPurchase({ seekerPhone: tx.seekerPhone, credits, transactionId: tx.id, reason: `bundle_purchase:${tx.productKey ?? "bundle"}`, metadata: { reference: tx.reference } });
      }
      await db.insert(notifications).values({ phoneNumber: tx.seekerPhone, type: "credits_purchased", title: "Contact credits added", body: `${credits} contact unlock credit${credits === 1 ? "" : "s"} added to your account.` , href: "/unlocks" });
    }
    return;
  }

  if (tx.purpose === "landlord_subscription") {
    const subId = String(meta.subscriptionId ?? "");
    if (!subId) return;
    const sub = await db.query.landlordSubscriptions.findFirst({ where: eq(landlordSubscriptions.id, subId) });
    if (!sub) return;
    const start = now();
    const end = new Date(start); end.setMonth(end.getMonth() + 1);
    await db.update(landlordSubscriptions).set({ status: "active", currentPeriodStart: start, currentPeriodEnd: end, lastTransactionId: tx.id, updatedAt: now() }).where(eq(landlordSubscriptions.id, sub.id));
    await db.insert(landlordSubscriptionEvents).values({ subscriptionId: sub.id, action: "payment_completed", previousStatus: sub.status, newStatus: "active", metadata: JSON.stringify({ reference: tx.reference, transactionId: tx.id }) });
    if (tx.organizationId) {
      await db.insert(notifications).values({ userId: tx.userId ?? undefined, type: "subscription_active", title: "Subscription active", body: `Your ${sub.productKey} plan is now active.`, href: "/landlord/billing" });
    }
    return;
  }

  if (tx.purpose === "service_order") {
    const orderId = String(meta.serviceOrderId ?? "");
    if (!orderId) return;
    const order = await db.query.serviceOrders.findFirst({ where: eq(serviceOrders.id, orderId) });
    if (!order) return;
    await db.update(serviceOrders).set({ paymentStatus: "paid", status: order.status === "awaiting_payment" ? "paid" : order.status, transactionId: tx.id, updatedAt: now() }).where(eq(serviceOrders.id, order.id));
    await db.insert(serviceOrderEvents).values({ serviceOrderId: order.id, actorUserId: tx.userId ?? null, status: "paid", note: `Payment confirmed (${tx.reference}).` });
    return;
  }

  if (tx.purpose === "promotion") {
    const campaignId = String(meta.campaignId ?? "");
    if (!campaignId) return;
    const campaign = await db.query.promotionCampaigns.findFirst({ where: eq(promotionCampaigns.id, campaignId) });
    if (!campaign) return;
    const product = tx.productKey ? await getPricingProductByKey(tx.productKey) : null;
    const days = product?.durationDays ?? 7;
    const start = now();
    const end = new Date(start); end.setDate(end.getDate() + days);
    await db.update(promotionCampaigns).set({ status: "active", startsAt: start, endsAt: end, transactionId: tx.id, updatedAt: now() }).where(eq(promotionCampaigns.id, campaign.id));
    return;
  }
}

function safeJson(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try { const v = JSON.parse(raw); return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {}; } catch { return {}; }
}
