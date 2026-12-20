import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { billingTransactions, landlordSubscriptions, listings, promotionCampaigns, seekers, serviceOrderEvents, serviceOrders, serviceRequests } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";
import { initiatePayment, newPaymentReference, PaymentNotConfiguredError } from "@/lib/payments";
import { createBillingTransaction, ensureFreeSubscription, getPricingProductByKey, listPricingProducts } from "@/lib/billing/service";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";

export async function GET() {
  const products = await listPricingProducts(true);
  return NextResponse.json({ products: products.map((p) => ({
    key: p.key,
    name: p.name,
    description: p.description,
    category: p.category,
    kind: p.kind,
    billingInterval: p.billingInterval,
    currency: p.currency,
    unitAmountMinor: p.currentPriceRwf,
    isQuoteBased: p.isQuoteBased,
    startingAt: p.startingAt,
    activeListingLimit: p.activeListingLimit,
    includedUnits: p.includedUnits,
    creditAmount: p.creditAmount,
    durationDays: p.durationDays,
    deliverables: p.deliverablesList,
    exclusions: p.exclusionsList,
    displayOrder: p.displayOrder,
  })) });
}

type Body = {
  productKey?: string;
  paymentMethod?: "mtn_momo" | "airtel_money";
  organizationId?: string;
  listingId?: string;
  serviceOrderId?: string;
  phone?: string;
};

export async function POST(req: Request) {
  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "invalid_body" }, { status: 400 }); }
  const productKey = String(body.productKey ?? "");
  const paymentMethod = body.paymentMethod === "airtel_money" ? "airtel_money" : "mtn_momo";
  const product = await getPricingProductByKey(productKey);
  if (!product || !product.active) return NextResponse.json({ error: "product_not_found" }, { status: 404 });
  if (product.isQuoteBased || product.kind === "quote") return NextResponse.json({ error: "quote_required" }, { status: 400 });
  if (product.unitAmountMinor <= 0) return NextResponse.json({ error: "not_purchasable" }, { status: 400 });

  if (product.category === "renter_unlock") {
    const sessionPhone = await getSeekerPhone();
    const phone = sessionPhone ?? normalizePhone(String(body.phone ?? ""));
    if (!isRwandanPhone(phone)) return NextResponse.json({ error: "phone_required" }, { status: 401 });
    await db.insert(seekers).values({ phoneNumber: phone }).onConflictDoNothing();
    const reference = newPaymentReference();
    const tx = await createBillingTransaction({
      reference,
      seekerPhone: phone,
      productKey: product.key,
      purpose: "unlock_bundle",
      amountRwf: product.unitAmountMinor,
      paymentMethod,
      metadata: { credits: product.creditAmount ?? 0 },
    });
    return await startPayment({ reference, phone, amountRwf: product.unitAmountMinor, paymentMethod, description: `HomeLinka ${product.name}`, listingId: String(body.listingId ?? "bundle"), txId: tx.id, extra: { kind: "unlock_bundle", credits: product.creditAmount ?? 0 } });
  }

  const phone = await getSeekerPhone();
  if (!phone) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const context = await getLandlordContext(phone);
  if (!context) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const organizationId = String(body.organizationId ?? "") || context.memberships.find((m) => m.status === "active" && m.role === "owner")?.organizationId || context.memberships.find((m) => m.status === "active")?.organizationId;
  if (!organizationId) return NextResponse.json({ error: "organization_required" }, { status: 400 });
  const membership = context.memberships.find((m) => m.organizationId === organizationId && m.status === "active");
  if (!membership) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  if (product.category === "landlord_plan") {
    if (membership.role !== "owner") return NextResponse.json({ error: "owner_required" }, { status: 403 });
    await ensureFreeSubscription(organizationId, context.user.id);
    const [sub] = await db.insert(landlordSubscriptions).values({
      organizationId,
      productId: product.id,
      productKey: product.key,
      status: "pending_payment",
      billingInterval: product.billingInterval ?? "monthly",
      metadata: JSON.stringify({ requestedByUserId: context.user.id }),
    }).returning();
    const reference = newPaymentReference();
    await createBillingTransaction({ reference, userId: context.user.id, organizationId, seekerPhone: phone, productKey: product.key, purpose: "landlord_subscription", amountRwf: product.unitAmountMinor, paymentMethod, metadata: { subscriptionId: sub.id } });
    return await startPayment({ reference, phone, amountRwf: product.unitAmountMinor, paymentMethod, description: `HomeLinka ${product.name} subscription`, listingId: "subscription", txId: sub.id, extra: { kind: "subscription", subscriptionId: sub.id } });
  }

  if (product.category === "promotion") {
    const listingId = String(body.listingId ?? "");
    const listing = await db.query.listings.findFirst({ where: eq(listings.id, listingId) });
    if (!listing || listing.organizationId !== organizationId) return NextResponse.json({ error: "listing_not_found" }, { status: 404 });
    if (listing.status !== "available") return NextResponse.json({ error: "listing_not_eligible" }, { status: 409 });
    const [campaign] = await db.insert(promotionCampaigns).values({
      listingId,
      organizationId,
      productKey: product.key,
      status: "pending_payment",
      amountRwf: product.unitAmountMinor,
      currency: "RWF",
      placement: "search",
      labelled: true,
      createdByUserId: context.user.id,
    }).returning();
    const reference = newPaymentReference();
    await createBillingTransaction({ reference, userId: context.user.id, organizationId, seekerPhone: phone, productKey: product.key, purpose: "promotion", amountRwf: product.unitAmountMinor, paymentMethod, metadata: { campaignId: campaign.id, listingId } });
    return await startPayment({ reference, phone, amountRwf: product.unitAmountMinor, paymentMethod, description: `HomeLinka ${product.name}`, listingId, txId: campaign.id, extra: { kind: "promotion", campaignId: campaign.id } });
  }

  if (product.category === "assisted_service" || product.category === "managed_service" || product.category === "professional_service") {
    const serviceOrderId = String(body.serviceOrderId ?? "");
    let order = serviceOrderId ? await db.query.serviceOrders.findFirst({ where: eq(serviceOrders.id, serviceOrderId) }) : null;
    if (!order) {
      const [request] = await db.insert(serviceRequests).values({
        organizationId,
        requesterUserId: context.user.id,
        requesterPhone: phone,
        listingId: body.listingId ? String(body.listingId) : null,
        productKey: product.key,
        status: "awaiting_payment",
        details: null,
      }).returning();
      const [created] = await db.insert(serviceOrders).values({
        serviceRequestId: request.id,
        organizationId,
        requesterUserId: context.user.id,
        requesterPhone: phone,
        listingId: body.listingId ? String(body.listingId) : null,
        productKey: product.key,
        status: "awaiting_payment",
        paymentStatus: "unpaid",
        fulfillmentStatus: "not_started",
        amountRwf: product.unitAmountMinor,
        currency: "RWF",
      }).returning();
      await db.insert(serviceOrderEvents).values({ serviceOrderId: created.id, actorUserId: context.user.id, status: "submitted", note: "Order created from catalogue." });
      order = created;
    }
    if (order.organizationId !== organizationId) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const reference = newPaymentReference();
    await createBillingTransaction({ reference, userId: context.user.id, organizationId, seekerPhone: phone, productKey: product.key, purpose: "service_order", amountRwf: order.amountRwf, paymentMethod, metadata: { serviceOrderId: order.id } });
    return await startPayment({ reference, phone, amountRwf: order.amountRwf, paymentMethod, description: `HomeLinka ${product.name}`, listingId: order.listingId ?? "service", txId: order.id, extra: { kind: "service_order", serviceOrderId: order.id } });
  }

  return NextResponse.json({ error: "unsupported_product" }, { status: 400 });
}

async function startPayment(input: { reference: string; phone: string; amountRwf: number; paymentMethod: "mtn_momo" | "airtel_money"; description: string; listingId: string; txId: string; extra: Record<string, unknown> }) {
  try {
    const initiation = await initiatePayment({
      reference: input.reference,
      phone: input.phone,
      amountRwf: input.amountRwf,
      paymentMethod: input.paymentMethod,
      description: input.description,
      listingId: input.listingId,
    });
    await writeAudit({ actor: `user:${input.phone}`, action: "billing.payment_started", entityType: "billing_transaction", entityId: input.txId, metadata: { reference: input.reference, amountRwf: input.amountRwf, mode: initiation.mode, ...input.extra } });
    return NextResponse.json({ ok: true, pending: true, reference: input.reference, amountRwf: input.amountRwf, paymentMethod: input.paymentMethod, mock: initiation.mode === "mock", ...input.extra });
  } catch (error) {
    const reason = error instanceof PaymentNotConfiguredError ? "payments_not_configured" : "payment_provider_failed";
    await db.update(billingTransactions).set({ status: "failed", failureReason: reason, updatedAt: new Date() }).where(eq(billingTransactions.reference, input.reference));
    return NextResponse.json({ error: reason }, { status: reason === "payments_not_configured" ? 503 : 502 });
  }
}

