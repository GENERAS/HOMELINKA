import { and, count, desc, eq, gte, ilike, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db";
import { auditLogs, billingTransactions, listings, refundRequests, staff, unlocks } from "@/db/schema";
import { hasNationalScope, listingScopeCondition } from "@/lib/access-scope";
import { sessionCan, type StaffSession } from "@/lib/staff-auth";

export const OPEN_REFUND_STATUSES = ["pending"] as const;

export type FinanceTone = "teal" | "coral" | "amber" | "gray" | "blue";

export function canAccessFinance(session: StaffSession): boolean {
  return sessionCan(session, "payments.view") || sessionCan(session, "refunds.view");
}

export function financePermissions(session: StaffSession) {
  return {
    canViewPayments: sessionCan(session, "payments.view"),
    canReconcile: sessionCan(session, "payments.reconcile"),
    canViewRefunds: sessionCan(session, "refunds.view"),
    canReviewRefunds: sessionCan(session, "refunds.review"),
    canApproveRefunds: sessionCan(session, "refunds.approve"),
  };
}

export function scopeLabel(session: StaffSession): string {
  if (hasNationalScope(session)) return "National scope";
  const parts = session.scopes.map((scope) =>
    scope.level === "district" ? `District ${scope.districtCode ?? ""}`.trim() : `Province ${scope.provinceCode}`,
  );
  return parts.length > 0 ? parts.join(", ") : "No assigned area";
}

export function formatRwf(value: number | null | undefined): string {
  return `${Number(value ?? 0).toLocaleString("en-US")} RWF`;
}

export function formatDate(value: Date | string | null | undefined, withTime = false): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  return withTime
    ? date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
    : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatRelative(value: Date | string | null | undefined): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days}d ago`;
  return formatDate(date);
}

export function startOfToday(): Date {
  const value = new Date();
  value.setHours(0, 0, 0, 0);
  return value;
}

export function paymentStatusTone(status: string): FinanceTone {
  if (status === "completed" || status === "paid") return "teal";
  if (status === "failed" || status === "expired" || status === "cancelled") return "coral";
  if (status === "pending" || status === "created") return "amber";
  return "gray";
}

export function refundStatusTone(status: string): FinanceTone {
  if (status === "refunded" || status === "approved") return "teal";
  if (status === "rejected") return "coral";
  if (status === "pending") return "amber";
  return "gray";
}

export function financeActionLabel(action: string): string {
  const labels: Record<string, string> = {
    "payment.reconcile": "Reconciled payment",
    "refund.create": "Created refund request",
    "refund.decide": "Decided refund",
    "report.confirm_refund": "Confirmed report refund",
  };
  return labels[action] ?? action.replaceAll(".", " ");
}

export function metadataValue(metadata: string | null, key: string): string | null {
  if (!metadata) return null;
  try {
    const parsed = JSON.parse(metadata) as Record<string, unknown>;
    const value = parsed[key];
    return typeof value === "string" ? value : value == null ? null : String(value);
  } catch {
    return null;
  }
}

const assignedStaff = alias(staff, "finance_assigned_staff");

export type PaymentRow = {
  id: string;
  seekerPhone: string;
  listingTitle: string;
  listingId: string;
  amountRwf: number;
  paymentMethod: string;
  gatewayReference: string | null;
  status: string;
  providerStatus: string | null;
  failureReason: string | null;
  createdAt: Date;
  paidAt: Date | null;
};

export type BillingTxRow = {
  id: string;
  reference: string;
  seekerPhone: string | null;
  organizationId: string | null;
  productKey: string | null;
  purpose: string;
  status: string;
  amountRwf: number;
  paymentMethod: string | null;
  providerStatus: string | null;
  createdAt: Date;
  paidAt: Date | null;
};

export type RefundRow = {
  id: string;
  requesterPhone: string;
  listingTitle: string | null;
  listingId: string | null;
  amountRwf: number;
  reason: string;
  status: string;
  assignedStaffId: string | null;
  assignedName: string | null;
  decisionReason: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
};

export type FinanceSummary = {
  pendingRefunds: number;
  failedPayments: number;
  pendingPayments: number;
  completedToday: number;
  revenueToday: number;
  billingCompletedToday: number;
  billingRevenueToday: number;
  assignedToMe: number;
};

function financeAuditScopeCondition(session: StaffSession): SQL | undefined {
  if (hasNationalScope(session)) return undefined;
  const provinceCodes = session.scopes.filter((s) => s.level === "province").map((s) => s.provinceCode);
  const districtCodes = session.scopes.filter((s) => s.level === "district" && s.districtCode != null).map((s) => s.districtCode as number);
  if (provinceCodes.length === 0 && districtCodes.length === 0) return sql`false`;
  return or(
    provinceCodes.length > 0 ? inArray(auditLogs.scopeProvince, provinceCodes) : undefined,
    districtCodes.length > 0 ? inArray(auditLogs.scopeDistrict, districtCodes) : undefined,
  );
}

export async function financeSummary(session: StaffSession): Promise<FinanceSummary> {
  const scope = listingScopeCondition(session);
  const today = startOfToday();
  const assignedCondition = session.staffId ? eq(refundRequests.assignedStaffId, session.staffId) : isNull(refundRequests.assignedStaffId);

  const [[pendingRefunds], [failedPayments], [pendingPayments], [completedToday], [revenueToday], [billingCompletedToday], [billingRevenueToday], [assignedToMe]] = await Promise.all([
    db.select({ n: count() }).from(refundRequests).leftJoin(listings, eq(refundRequests.listingId, listings.id)).where(and(eq(refundRequests.status, "pending"), scope)),
    db.select({ n: count() }).from(unlocks).innerJoin(listings, eq(unlocks.listingId, listings.id)).where(and(eq(unlocks.status, "failed"), scope)),
    db.select({ n: count() }).from(unlocks).innerJoin(listings, eq(unlocks.listingId, listings.id)).where(and(eq(unlocks.status, "pending"), scope)),
    db.select({ n: count() }).from(unlocks).innerJoin(listings, eq(unlocks.listingId, listings.id)).where(and(eq(unlocks.status, "completed"), gte(unlocks.paidAt, today), scope)),
    db.select({ total: sql<number>`coalesce(sum(${unlocks.amountRwf}), 0)::int` }).from(unlocks).innerJoin(listings, eq(unlocks.listingId, listings.id)).where(and(eq(unlocks.status, "completed"), gte(unlocks.paidAt, today), scope)),
    hasNationalScope(session)
      ? db.select({ n: count() }).from(billingTransactions).where(and(eq(billingTransactions.status, "completed"), gte(billingTransactions.paidAt, today)))
      : Promise.resolve([{ n: 0 }]),
    hasNationalScope(session)
      ? db.select({ total: sql<number>`coalesce(sum(${billingTransactions.amountRwf}), 0)::int` }).from(billingTransactions).where(and(eq(billingTransactions.status, "completed"), gte(billingTransactions.paidAt, today)))
      : Promise.resolve([{ total: 0 }]),
    db.select({ n: count() }).from(refundRequests).leftJoin(listings, eq(refundRequests.listingId, listings.id)).where(and(assignedCondition, eq(refundRequests.status, "pending"), scope)),
  ]);

  return {
    pendingRefunds: Number(pendingRefunds?.n ?? 0),
    failedPayments: Number(failedPayments?.n ?? 0),
    pendingPayments: Number(pendingPayments?.n ?? 0),
    completedToday: Number(completedToday?.n ?? 0),
    revenueToday: Number(revenueToday?.total ?? 0),
    billingCompletedToday: Number((billingCompletedToday as { n: number })?.n ?? 0),
    billingRevenueToday: Number((billingRevenueToday as { total: number })?.total ?? 0),
    assignedToMe: Number(assignedToMe?.n ?? 0),
  };
}

export async function loadPayments(session: StaffSession, options?: { status?: string; search?: string; limit?: number }): Promise<PaymentRow[]> {
  const scope = listingScopeCondition(session);
  const conditions: SQL[] = [];
  if (scope) conditions.push(scope);
  if (options?.status && options.status !== "all") conditions.push(eq(unlocks.status, options.status as "pending" | "completed" | "failed"));
  const q = options?.search?.trim();
  if (q) {
    const like = `%${q}%`;
    conditions.push(or(ilike(unlocks.seekerPhone, like), ilike(listings.title, like), ilike(unlocks.gatewayReference, like))!);
  }
  return db
    .select({
      id: unlocks.id,
      seekerPhone: unlocks.seekerPhone,
      listingTitle: listings.title,
      listingId: listings.id,
      amountRwf: unlocks.amountRwf,
      paymentMethod: unlocks.paymentMethod,
      gatewayReference: unlocks.gatewayReference,
      status: unlocks.status,
      providerStatus: unlocks.providerStatus,
      failureReason: unlocks.failureReason,
      createdAt: unlocks.createdAt,
      paidAt: unlocks.paidAt,
    })
    .from(unlocks)
    .innerJoin(listings, eq(unlocks.listingId, listings.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(unlocks.createdAt))
    .limit(options?.limit ?? 100);
}

export async function loadBillingTransactions(session: StaffSession, options?: { status?: string; search?: string; limit?: number }): Promise<BillingTxRow[]> {
  if (!hasNationalScope(session)) return [];
  const conditions: SQL[] = [];
  if (options?.status && options.status !== "all") conditions.push(eq(billingTransactions.status, options.status));
  const q = options?.search?.trim();
  if (q) {
    const like = `%${q}%`;
    conditions.push(or(ilike(billingTransactions.reference, like), ilike(billingTransactions.seekerPhone, like), ilike(billingTransactions.productKey, like), ilike(billingTransactions.purpose, like))!);
  }
  return db
    .select({
      id: billingTransactions.id,
      reference: billingTransactions.reference,
      seekerPhone: billingTransactions.seekerPhone,
      organizationId: billingTransactions.organizationId,
      productKey: billingTransactions.productKey,
      purpose: billingTransactions.purpose,
      status: billingTransactions.status,
      amountRwf: billingTransactions.amountRwf,
      paymentMethod: billingTransactions.paymentMethod,
      providerStatus: billingTransactions.providerStatus,
      createdAt: billingTransactions.createdAt,
      paidAt: billingTransactions.paidAt,
    })
    .from(billingTransactions)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(billingTransactions.createdAt))
    .limit(options?.limit ?? 100);
}

export async function loadRefunds(session: StaffSession, options?: { status?: string; search?: string; assignedToMe?: boolean; limit?: number }): Promise<RefundRow[]> {
  const scope = listingScopeCondition(session);
  const conditions: SQL[] = [];
  if (scope) conditions.push(scope);
  if (options?.status && options.status !== "all") conditions.push(eq(refundRequests.status, options.status));
  if (options?.assignedToMe) {
    conditions.push(session.staffId ? eq(refundRequests.assignedStaffId, session.staffId) : isNull(refundRequests.assignedStaffId));
  }
  const q = options?.search?.trim();
  if (q) {
    const like = `%${q}%`;
    conditions.push(or(ilike(refundRequests.requesterPhone, like), ilike(listings.title, like), ilike(refundRequests.reason, like))!);
  }

  return db
    .select({
      id: refundRequests.id,
      requesterPhone: refundRequests.requesterPhone,
      listingTitle: listings.title,
      listingId: listings.id,
      amountRwf: refundRequests.amountRwf,
      reason: refundRequests.reason,
      status: refundRequests.status,
      assignedStaffId: refundRequests.assignedStaffId,
      assignedName: assignedStaff.name,
      decisionReason: refundRequests.decisionReason,
      createdAt: refundRequests.createdAt,
      reviewedAt: refundRequests.reviewedAt,
    })
    .from(refundRequests)
    .leftJoin(listings, eq(refundRequests.listingId, listings.id))
    .leftJoin(assignedStaff, eq(refundRequests.assignedStaffId, assignedStaff.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(refundRequests.createdAt))
    .limit(options?.limit ?? 100);
}

export type FinanceAuditRow = {
  id: string;
  action: string;
  actorRole: string | null;
  entityType: string;
  entityId: string | null;
  reason: string | null;
  metadata: string | null;
  createdAt: Date;
};

export async function loadFinanceHistory(session: StaffSession, limit = 120): Promise<FinanceAuditRow[]> {
  const scope = financeAuditScopeCondition(session);
  const actions = ["payment.reconcile", "refund.create", "refund.decide", "report.confirm_refund"] as const;
  const conditions: SQL[] = [inArray(auditLogs.action, [...actions])];
  if (scope) conditions.push(scope);
  return db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      actorRole: auditLogs.actorRole,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      reason: auditLogs.reason,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(and(...conditions))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}
