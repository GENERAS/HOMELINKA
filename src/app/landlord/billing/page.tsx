import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";
import { countActiveListings, ensureFreeSubscription, getOrganizationPlanLimit, listPricingProducts } from "@/lib/billing/service";
import { db } from "@/db";
import { billingTransactions, listings, promotionCampaigns, serviceOrders } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { LandlordBillingClient } from "./billing-client";

export const metadata: Metadata = { title: "Plans & Services" };

async function BillingContent() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");
  const org = context.memberships.find((m) => m.status === "active" && m.role === "owner") ?? context.memberships.find((m) => m.status === "active");
  if (!org) redirect("/landlord/onboarding");
  await ensureFreeSubscription(org.organizationId, context.user.id);
  const [plan, products, activeCount, orders, campaigns, txs, listingRows] = await Promise.all([
    getOrganizationPlanLimit(org.organizationId),
    listPricingProducts(true),
    countActiveListings(org.organizationId),
    db.select().from(serviceOrders).where(eq(serviceOrders.organizationId, org.organizationId)).orderBy(desc(serviceOrders.createdAt)).limit(20),
    db.select().from(promotionCampaigns).where(eq(promotionCampaigns.organizationId, org.organizationId)).orderBy(desc(promotionCampaigns.createdAt)).limit(20),
    db.select().from(billingTransactions).where(eq(billingTransactions.organizationId, org.organizationId)).orderBy(desc(billingTransactions.createdAt)).limit(20),
    db.select({ id: listings.id, title: listings.title, status: listings.status, villageName: listings.villageName, sectorName: listings.sectorName, districtName: listings.districtName }).from(listings).where(eq(listings.organizationId, org.organizationId)).orderBy(desc(listings.createdAt)).limit(100),
  ]);
  const listingTitle = new Map(listingRows.map((l) => [l.id, l.title]));
  return <LandlordBillingClient organizationId={org.organizationId} plan={plan} activeCount={activeCount} products={products.map((p) => ({ key: p.key, name: p.name, description: p.description ?? "", category: p.category, kind: p.kind, billingInterval: p.billingInterval, unitAmountMinor: p.currentPriceRwf, isQuoteBased: p.isQuoteBased, startingAt: p.startingAt, activeListingLimit: p.activeListingLimit, includedUnits: p.includedUnits, creditAmount: p.creditAmount, deliverables: p.deliverablesList, exclusions: p.exclusionsList }))} listings={listingRows.filter((l) => l.status === "available").map((l) => ({ id: l.id, title: l.title, area: [l.villageName, l.sectorName, l.districtName].filter(Boolean).join(", ") }))} orders={orders.map((o) => ({ id: o.id, productKey: o.productKey, status: o.status, paymentStatus: o.paymentStatus, fulfillmentStatus: o.fulfillmentStatus, amountRwf: o.amountRwf, createdAt: o.createdAt.toISOString() }))} campaigns={campaigns.map((c) => ({ id: c.id, listingId: c.listingId, listingTitle: listingTitle.get(c.listingId) ?? "Listing", productKey: c.productKey, status: c.status, amountRwf: c.amountRwf, startsAt: c.startsAt?.toISOString() ?? null, endsAt: c.endsAt?.toISOString() ?? null }))} transactions={txs.map((t) => ({ id: t.id, reference: t.reference, productKey: t.productKey, purpose: t.purpose, status: t.status, amountRwf: t.amountRwf, createdAt: t.createdAt.toISOString() }))} />;
}

export default function LandlordBillingPage() {
  return <Suspense fallback={<main className="mx-auto max-w-[1100px] p-6"><div className="h-40 animate-pulse rounded-2xl bg-[#E5EAE7]" /></main>}><BillingContent /></Suspense>;
}
