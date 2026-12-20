import { and, desc, eq, gt, isNull, or, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  billingTransactions,
  contactCreditLedgers,
  landlordSubscriptionEvents,
  landlordSubscriptions,
  listings,
  pricingProductPrices,
  pricingProducts,
  seekers,
} from "@/db/schema";
import { DEFAULT_PRICING_PRODUCTS } from "./catalog";

function now() {
  return new Date();
}

function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function parseJsonObject(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export type ResolvedProduct = typeof pricingProducts.$inferSelect & {
  deliverablesList: string[];
  exclusionsList: string[];
  entitlementsObject: Record<string, unknown>;
  currentPriceRwf: number;
};

function resolve(row: typeof pricingProducts.$inferSelect): ResolvedProduct {
  return {
    ...row,
    deliverablesList: parseJsonArray(row.deliverables),
    exclusionsList: parseJsonArray(row.exclusions),
    entitlementsObject: parseJsonObject(row.entitlements),
    currentPriceRwf: row.unitAmountMinor,
  };
}

export async function ensurePricingCatalog() {
  const existing = await db.select({ key: pricingProducts.key }).from(pricingProducts);
  const have = new Set(existing.map((r) => r.key));
  for (const seed of DEFAULT_PRICING_PRODUCTS) {
    if (have.has(seed.key)) continue;
    const [inserted] = await db
      .insert(pricingProducts)
      .values({
        key: seed.key,
        name: seed.name,
        description: seed.description,
        category: seed.category,
        kind: seed.kind,
        billingInterval: seed.billingInterval ?? null,
        currency: "RWF",
        unitAmountMinor: seed.unitAmountMinor,
        isQuoteBased: seed.isQuoteBased ?? false,
        startingAt: seed.startingAt ?? false,
        activeListingLimit: seed.activeListingLimit ?? null,
        includedUnits: seed.includedUnits ?? null,
        creditAmount: seed.creditAmount ?? null,
        durationDays: seed.durationDays ?? null,
        deliverables: JSON.stringify(seed.deliverables ?? []),
        exclusions: JSON.stringify(seed.exclusions ?? []),
        entitlements: JSON.stringify(seed.entitlements ?? {}),
        active: true,
        displayOrder: seed.displayOrder,
      })
      .returning({ id: pricingProducts.id, unitAmountMinor: pricingProducts.unitAmountMinor });
    await db.insert(pricingProductPrices).values({
      productId: inserted.id,
      currency: "RWF",
      unitAmountMinor: inserted.unitAmountMinor,
      effectiveFrom: new Date(),
      reason: "seed",
    });
  }
}

export async function listPricingProducts(activeOnly = true): Promise<ResolvedProduct[]> {
  await ensurePricingCatalog();
  const rows = await db
    .select()
    .from(pricingProducts)
    .where(activeOnly ? eq(pricingProducts.active, true) : undefined)
    .orderBy(pricingProducts.displayOrder, pricingProducts.name);
  return rows.map(resolve);
}

export async function getPricingProductByKey(key: string): Promise<ResolvedProduct | null> {
  await ensurePricingCatalog();
  const row = await db.query.pricingProducts.findFirst({ where: eq(pricingProducts.key, key) });
  return row ? resolve(row) : null;
}

export async function getActivePlanForOrganization(organizationId: string) {
  const row = await db.query.landlordSubscriptions.findFirst({
    where: and(
      eq(landlordSubscriptions.organizationId, organizationId),
      inStatus(landlordSubscriptions.status, ["active", "trialing", "past_due", "cancelled_pending"]),
      or(isNull(landlordSubscriptions.currentPeriodEnd), gt(landlordSubscriptions.currentPeriodEnd, now())),
    ),
    orderBy: [desc(landlordSubscriptions.createdAt)],
  });
  if (!row) return null;
  const product = row.productId
    ? await db.query.pricingProducts.findFirst({ where: eq(pricingProducts.id, row.productId) })
    : await db.query.pricingProducts.findFirst({ where: eq(pricingProducts.key, row.productKey) });
  return { subscription: row, product: product ? resolve(product) : null };
}

function inStatus(column: typeof landlordSubscriptions.status, values: string[]) {
  return or(...values.map((v) => eq(column, v)));
}

export async function getOrganizationPlanLimit(organizationId: string): Promise<{ planKey: string; planName: string; activeListingLimit: number | null; expiresAt: Date | null; status: string }> {
  const active = await getActivePlanForOrganization(organizationId);
  if (active?.product) {
    const limit = active.product.activeListingLimit ?? (typeof active.product.entitlementsObject.activeListingLimit === "number" ? (active.product.entitlementsObject.activeListingLimit as number) : null);
    return {
      planKey: active.product.key,
      planName: active.product.name,
      activeListingLimit: limit,
      expiresAt: active.subscription.currentPeriodEnd,
      status: active.subscription.status,
    };
  }
  const free = await getPricingProductByKey("plan_free");
  return {
    planKey: "plan_free",
    planName: free?.name ?? "DIY Free",
    activeListingLimit: free?.activeListingLimit ?? 2,
    expiresAt: null,
    status: "active",
  };
}

export async function countActiveListings(organizationId: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(listings)
    .where(and(eq(listings.organizationId, organizationId), or(eq(listings.status, "available"), eq(listings.status, "approved"), eq(listings.status, "pending"), eq(listings.status, "under_review"), eq(listings.status, "requires_correction"), eq(listings.status, "confirmation_required"), eq(listings.status, "temporarily_unavailable"))));
  return row?.n ?? 0;
}

export async function assertCanCreateListing(organizationId: string): Promise<{ ok: true } | { ok: false; error: string; limit: number | null; planName: string }> {
  const plan = await getOrganizationPlanLimit(organizationId);
  const used = await countActiveListings(organizationId);
  if (plan.activeListingLimit != null && used >= plan.activeListingLimit) {
    return { ok: false, error: "plan_listing_limit_reached", limit: plan.activeListingLimit, planName: plan.planName };
  }
  return { ok: true };
}

export async function ensureFreeSubscription(organizationId: string, actorUserId?: string | null) {
  const existing = await db.query.landlordSubscriptions.findFirst({
    where: and(eq(landlordSubscriptions.organizationId, organizationId), inStatus(landlordSubscriptions.status, ["active", "trialing", "past_due", "cancelled_pending"])),
  });
  if (existing) return existing;
  const free = await getPricingProductByKey("plan_free");
  const [sub] = await db.insert(landlordSubscriptions).values({
    organizationId,
    productId: free?.id ?? null,
    productKey: "plan_free",
    status: "active",
    billingInterval: "monthly",
    currentPeriodStart: now(),
    currentPeriodEnd: null,
    metadata: JSON.stringify({ source: "auto_free" }),
  }).returning();
  await db.insert(landlordSubscriptionEvents).values({
    subscriptionId: sub.id,
    actorUserId: actorUserId ?? null,
    action: "activated_free",
    previousStatus: null,
    newStatus: "active",
    metadata: JSON.stringify({ planKey: "plan_free" }),
  });
  return sub;
}

export async function recordContactCreditPurchase(input: { seekerPhone: string; credits: number; transactionId?: string | null; reason: string; metadata?: Record<string, unknown> }) {
  await db.insert(seekers).values({ phoneNumber: input.seekerPhone }).onConflictDoNothing();
  await db.execute(sql`update ${seekers} set ${sql.identifier("free_unlock_credits")} = ${seekers.freeUnlockCredits} + ${input.credits}, ${sql.identifier("updated_at")} = now() where ${seekers.phoneNumber} = ${input.seekerPhone}`);
  const [row] = await db.select({ balance: seekers.freeUnlockCredits }).from(seekers).where(eq(seekers.phoneNumber, input.seekerPhone));
  await db.insert(contactCreditLedgers).values({
    seekerPhone: input.seekerPhone,
    delta: input.credits,
    balanceAfter: row?.balance ?? null,
    reason: input.reason,
    transactionId: input.transactionId ?? null,
    metadata: input.metadata ? JSON.stringify(input.metadata) : null,
  });
  return row?.balance ?? 0;
}

export async function recordContactCreditConsumption(input: { seekerPhone: string; unlockId?: string | null; reason: string; metadata?: Record<string, unknown> }) {
  await db.execute(sql`update ${seekers} set ${sql.identifier("free_unlock_credits")} = ${seekers.freeUnlockCredits} - 1, ${sql.identifier("updated_at")} = now() where ${seekers.phoneNumber} = ${input.seekerPhone} and ${seekers.freeUnlockCredits} > 0`);
  const [row] = await db.select({ balance: seekers.freeUnlockCredits }).from(seekers).where(eq(seekers.phoneNumber, input.seekerPhone));
  await db.insert(contactCreditLedgers).values({
    seekerPhone: input.seekerPhone,
    delta: -1,
    balanceAfter: row?.balance ?? null,
    reason: input.reason,
    unlockId: input.unlockId ?? null,
    metadata: input.metadata ? JSON.stringify(input.metadata) : null,
  });
  return row?.balance ?? 0;
}

export async function createBillingTransaction(input: {
  reference: string;
  userId?: string | null;
  organizationId?: string | null;
  seekerPhone?: string | null;
  productKey?: string | null;
  purpose: string;
  amountRwf: number;
  paymentMethod?: string | null;
  idempotencyKey?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const [row] = await db.insert(billingTransactions).values({
    reference: input.reference,
    userId: input.userId ?? null,
    organizationId: input.organizationId ?? null,
    seekerPhone: input.seekerPhone ?? null,
    productKey: input.productKey ?? null,
    purpose: input.purpose,
    status: "pending",
    amountRwf: input.amountRwf,
    currency: "RWF",
    paymentMethod: input.paymentMethod ?? null,
    idempotencyKey: input.idempotencyKey ?? null,
    metadata: input.metadata ? JSON.stringify(input.metadata) : null,
  }).returning();
  return row;
}

export async function markBillingTransaction(input: { reference: string; status: "completed" | "failed" | "cancelled"; providerStatus?: string | null; failureReason?: string | null; providerReference?: string | null; paidAt?: Date | null }) {
  const [row] = await db.update(billingTransactions).set({
    status: input.status,
    providerStatus: input.providerStatus ?? null,
    failureReason: input.failureReason ?? null,
    providerReference: input.providerReference ?? null,
    paidAt: input.status === "completed" ? (input.paidAt ?? now()) : null,
    updatedAt: now(),
  }).where(and(eq(billingTransactions.reference, input.reference), eq(billingTransactions.status, "pending"))).returning();
  return row ?? null;
}

export async function getBillingTransactionByReference(reference: string) {
  return db.query.billingTransactions.findFirst({ where: eq(billingTransactions.reference, reference) });
}

export function formatRwf(amount: number) {
  return `${amount.toLocaleString("en-US")} RWF`;
}

