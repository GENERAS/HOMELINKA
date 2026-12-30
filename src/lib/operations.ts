import { and, desc, eq, gte, inArray, isNotNull, lt, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  auditLogs,
  districts,
  listings,
  moderationCases,
  provinces,
  reports,
  staff,
  supportTickets,
  systemErrors,
  systemIncidents,
  verificationCases,
} from "@/db/schema";
import { hasNationalScope, listingScopeCondition } from "@/lib/access-scope";
import { sessionCan, type StaffSession } from "@/lib/staff-auth";

export type OperationsTone = "teal" | "coral" | "amber" | "gray" | "blue";

export function canAccessOperations(session: StaffSession): boolean {
  return (
    session.role === "operations" ||
    session.role === "admin" ||
    session.role === "superadmin" ||
    (sessionCan(session, "staff.view") && sessionCan(session, "analytics.view"))
  );
}

export function operationsPermissions(session: StaffSession) {
  return {
    canViewProperties: sessionCan(session, "properties.view"),
    canViewVerification: sessionCan(session, "verification.view"),
    canViewSupport: sessionCan(session, "support.view"),
    canAssignSupport: sessionCan(session, "support.assign"),
    canViewStaff: sessionCan(session, "staff.view"),
    canAssignStaff: sessionCan(session, "staff.assign"),
    canViewAnalytics: sessionCan(session, "analytics.view"),
    canViewAudit: sessionCan(session, "audit.view"),
    canViewSettings: sessionCan(session, "settings.view"),
  };
}

export function operationsScopeLabel(session: StaffSession): string {
  if (hasNationalScope(session)) return "National scope";
  const parts = session.scopes.map((scope) =>
    scope.level === "district"
      ? `District ${scope.districtCode ?? ""}`.trim()
      : `Province ${scope.provinceCode}`,
  );
  return parts.length > 0 ? parts.join(", ") : "No assigned area";
}

export function sevenDayWindow(): { weekStart: Date; days: string[] } {
  const now = Date.now();
  const weekStart = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const days = Array.from({ length: 7 }, (_, index) =>
    new Date(now - (6 - index) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  return { weekStart, days };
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

export function operationsActionLabel(action: string): string {
  const labels: Record<string, string> = {
    "moderation.decide": "Reviewed listing",
    "verification.decide": "Reviewed verification",
    "support.assign": "Assigned support ticket",
    "support.close": "Closed support ticket",
    "staff.assign": "Assigned staff workload",
    "incident.create": "Created incident",
    "incident.resolve": "Resolved incident",
    "staff.invite": "Invited staff",
    "staff.role_change": "Changed staff role",
  };
  return labels[action] ?? action.replaceAll(".", " ");
}

export function operationsStatusTone(status: string): OperationsTone {
  if (["available", "approved", "verified", "resolved", "closed", "completed"].includes(status)) return "teal";
  if (["rejected", "failed", "critical", "high", "overdue", "escalated"].includes(status)) return "coral";
  if (["pending", "submitted", "open", "in_progress", "medium"].includes(status)) return "amber";
  if (["assigned", "reviewing", "investigating"].includes(status)) return "blue";
  return "gray";
}

function auditScopeCondition(session: StaffSession): SQL | undefined {
  if (hasNationalScope(session)) return undefined;
  const provinceCodes = session.scopes
    .filter((item) => item.level === "province")
    .map((item) => item.provinceCode);
  const districtCodes = session.scopes
    .filter((item) => item.level === "district" && item.districtCode != null)
    .map((item) => item.districtCode as number);
  if (provinceCodes.length === 0 && districtCodes.length === 0) return sql`false`;
  return or(
    provinceCodes.length ? inArray(auditLogs.scopeProvince, provinceCodes) : undefined,
    districtCodes.length ? inArray(auditLogs.scopeDistrict, districtCodes) : undefined,
  );
}

export type OperationsSummary = {
  pendingModeration: number;
  pendingVerification: number;
  openSupport: number;
  overdueSupport: number;
  escalatedSupport: number;
  openReports: number;
  openIncidents: number;
  openSystemErrors: number;
  activeStaff: number;
  availableListings: number;
  assignedToMe: number;
  moderationDecisions24h: number;
  verificationDecisions24h: number;
  resolvedTickets24h: number;
};

export async function operationsSummary(session: StaffSession): Promise<OperationsSummary> {
  const scope = listingScopeCondition(session);
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const permissions = operationsPermissions(session);
  const staffId = session.staffId;

  const [
    moderationPendingRows,
    verificationPendingRows,
    supportOpenRows,
    supportOverdueRows,
    supportEscalatedRows,
    reportOpenRows,
    incidentOpenRows,
    errorOpenRows,
    staffRows,
    listingAvailableRows,
    assignedModerationRows,
    assignedVerificationRows,
    assignedSupportRows,
    moderationDecidedRows,
    verificationDecidedRows,
    resolvedSupportRows,
  ] = await Promise.all([
    permissions.canViewProperties
      ? db.select({ value: sql<number>`count(*)::int` }).from(moderationCases)
          .innerJoin(listings, eq(moderationCases.listingId, listings.id))
          .where(and(eq(moderationCases.status, "pending"), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewVerification
      ? db.select({ value: sql<number>`count(*)::int` }).from(verificationCases)
          .leftJoin(listings, eq(verificationCases.listingId, listings.id))
          .where(and(eq(verificationCases.status, "submitted"), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewSupport
      ? db.select({ value: sql<number>`count(*)::int` }).from(supportTickets)
          .leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(and(eq(supportTickets.status, "open"), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewSupport
      ? db.select({ value: sql<number>`count(*)::int` }).from(supportTickets)
          .leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(and(eq(supportTickets.status, "open"), isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date()), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewSupport
      ? db.select({ value: sql<number>`count(*)::int` }).from(supportTickets)
          .leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(and(eq(supportTickets.status, "open"), eq(supportTickets.priority, "high"), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewSupport
      ? db.select({ value: sql<number>`count(*)::int` }).from(reports)
          .innerJoin(listings, eq(reports.listingId, listings.id))
          .where(and(eq(reports.adminStatus, "open"), scope))
      : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(systemIncidents).where(eq(systemIncidents.status, "open")),
    db.select({ value: sql<number>`count(*)::int` }).from(systemErrors).where(eq(systemErrors.status, "open")),
    permissions.canViewStaff
      ? db.select({ value: sql<number>`count(*)::int` }).from(staff).where(eq(staff.isActive, true))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewProperties
      ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(and(eq(listings.status, "available"), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewProperties && staffId
      ? db.select({ value: sql<number>`count(*)::int` }).from(moderationCases)
          .innerJoin(listings, eq(moderationCases.listingId, listings.id))
          .where(and(eq(moderationCases.status, "pending"), eq(moderationCases.assignedStaffId, staffId), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewVerification && staffId
      ? db.select({ value: sql<number>`count(*)::int` }).from(verificationCases)
          .leftJoin(listings, eq(verificationCases.listingId, listings.id))
          .where(and(eq(verificationCases.status, "submitted"), eq(verificationCases.assignedStaffId, staffId), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewSupport && staffId
      ? db.select({ value: sql<number>`count(*)::int` }).from(supportTickets)
          .leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(and(eq(supportTickets.status, "open"), eq(supportTickets.assignedStaffId, staffId), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewProperties
      ? db.select({ value: sql<number>`count(*)::int` }).from(moderationCases)
          .innerJoin(listings, eq(moderationCases.listingId, listings.id))
          .where(and(isNotNull(moderationCases.decidedAt), gte(moderationCases.decidedAt, dayAgo), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewVerification
      ? db.select({ value: sql<number>`count(*)::int` }).from(verificationCases)
          .leftJoin(listings, eq(verificationCases.listingId, listings.id))
          .where(and(isNotNull(verificationCases.decidedAt), gte(verificationCases.decidedAt, dayAgo), scope))
      : Promise.resolve([{ value: 0 }]),
    permissions.canViewSupport
      ? db.select({ value: sql<number>`count(*)::int` }).from(supportTickets)
          .leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(and(isNotNull(supportTickets.closedAt), gte(supportTickets.closedAt, dayAgo), scope))
      : Promise.resolve([{ value: 0 }]),
  ]);

  return {
    pendingModeration: moderationPendingRows[0]?.value ?? 0,
    pendingVerification: verificationPendingRows[0]?.value ?? 0,
    openSupport: supportOpenRows[0]?.value ?? 0,
    overdueSupport: supportOverdueRows[0]?.value ?? 0,
    escalatedSupport: supportEscalatedRows[0]?.value ?? 0,
    openReports: reportOpenRows[0]?.value ?? 0,
    openIncidents: incidentOpenRows[0]?.value ?? 0,
    openSystemErrors: errorOpenRows[0]?.value ?? 0,
    activeStaff: staffRows[0]?.value ?? 0,
    availableListings: listingAvailableRows[0]?.value ?? 0,
    assignedToMe:
      (assignedModerationRows[0]?.value ?? 0) +
      (assignedVerificationRows[0]?.value ?? 0) +
      (assignedSupportRows[0]?.value ?? 0),
    moderationDecisions24h: moderationDecidedRows[0]?.value ?? 0,
    verificationDecisions24h: verificationDecidedRows[0]?.value ?? 0,
    resolvedTickets24h: resolvedSupportRows[0]?.value ?? 0,
  };
}

export type OperationsQueueItem = {
  key: string;
  kind: "moderation" | "verification" | "support" | "report";
  title: string;
  detail: string;
  status: string;
  priority: string | null;
  assignedName: string | null;
  createdAt: Date;
  overdue: boolean;
  href: string;
};

export async function loadOperationsQueues(session: StaffSession, limit = 12): Promise<OperationsQueueItem[]> {
  const scope = listingScopeCondition(session);
  const permissions = operationsPermissions(session);
  const now = new Date();

  const [moderationRows, verificationRows, supportRows, reportRows, staffRows] = await Promise.all([
    permissions.canViewProperties
      ? db.select({
          id: moderationCases.id,
          status: moderationCases.status,
          reason: moderationCases.reason,
          assignedStaffId: moderationCases.assignedStaffId,
          createdAt: moderationCases.createdAt,
          listingTitle: listings.title,
          listingDistrict: listings.districtName,
        }).from(moderationCases)
          .innerJoin(listings, eq(moderationCases.listingId, listings.id))
          .where(eq(moderationCases.status, "pending"))
          .orderBy(desc(moderationCases.createdAt))
          .limit(limit)
      : Promise.resolve([]),
    permissions.canViewVerification
      ? db.select({
          id: verificationCases.id,
          listingId: verificationCases.listingId,
          status: verificationCases.status,
          subjectType: verificationCases.subjectType,
          evidenceSummary: verificationCases.evidenceSummary,
          assignedStaffId: verificationCases.assignedStaffId,
          createdAt: verificationCases.createdAt,
          listingTitle: listings.title,
        }).from(verificationCases)
          .leftJoin(listings, eq(verificationCases.listingId, listings.id))
          .where(eq(verificationCases.status, "submitted"))
          .orderBy(desc(verificationCases.createdAt))
          .limit(limit)
      : Promise.resolve([]),
    permissions.canViewSupport
      ? db.select({
          id: supportTickets.id,
          listingId: supportTickets.listingId,
          ticketNumber: supportTickets.ticketNumber,
          subject: supportTickets.subject,
          status: supportTickets.status,
          priority: supportTickets.priority,
          category: supportTickets.category,
          assignedStaffId: supportTickets.assignedStaffId,
          slaDueAt: supportTickets.slaDueAt,
          createdAt: supportTickets.createdAt,
        }).from(supportTickets)
          .where(eq(supportTickets.status, "open"))
          .orderBy(desc(supportTickets.createdAt))
          .limit(limit)
      : Promise.resolve([]),
    permissions.canViewSupport
      ? db.select({
          id: reports.id,
          reason: reports.reason,
          adminStatus: reports.adminStatus,
          details: reports.details,
          createdAt: reports.createdAt,
          listingTitle: listings.title,
        }).from(reports)
          .innerJoin(listings, eq(reports.listingId, listings.id))
          .where(eq(reports.adminStatus, "open"))
          .orderBy(desc(reports.createdAt))
          .limit(limit)
      : Promise.resolve([]),
    permissions.canViewStaff
      ? db.select({ id: staff.id, name: staff.name }).from(staff)
      : Promise.resolve([]),
  ]);

  const staffNames = new Map(staffRows.map((row) => [row.id, row.name]));
  const scopedListingIds = scope
    ? new Set((await db.select({ id: listings.id }).from(listings).where(scope)).map((row) => row.id))
    : null;

  const items: OperationsQueueItem[] = [];
  for (const row of moderationRows) {
    if (scopedListingIds && !scopedListingIds.has(row.id)) continue;
    items.push({
      key: `moderation:${row.id}`,
      kind: "moderation",
      title: row.listingTitle ?? "Listing review",
      detail: row.reason || row.listingDistrict || "Pending moderation decision",
      status: row.status,
      priority: null,
      assignedName: row.assignedStaffId ? staffNames.get(row.assignedStaffId) ?? null : null,
      createdAt: row.createdAt,
      overdue: false,
      href: "/operations/queues?tab=moderation",
    });
  }
  for (const row of verificationRows) {
    if (scopedListingIds && (!row.listingId || !scopedListingIds.has(row.listingId))) continue;
    items.push({
      key: `verification:${row.id}`,
      kind: "verification",
      title: row.listingTitle ?? row.subjectType,
      detail: row.evidenceSummary || "Evidence submitted for review",
      status: row.status,
      priority: null,
      assignedName: row.assignedStaffId ? staffNames.get(row.assignedStaffId) ?? null : null,
      createdAt: row.createdAt,
      overdue: false,
      href: "/operations/queues?tab=verification",
    });
  }
  for (const row of supportRows) {
    if (scopedListingIds && (!row.listingId || !scopedListingIds.has(row.listingId))) continue;
    items.push({
      key: `support:${row.id}`,
      kind: "support",
      title: `${row.ticketNumber} - ${row.subject}`,
      detail: `${row.category} ticket${row.priority === "high" ? " · High priority" : ""}`,
      status: row.status,
      priority: row.priority,
      assignedName: row.assignedStaffId ? staffNames.get(row.assignedStaffId) ?? null : null,
      createdAt: row.createdAt,
      overdue: Boolean(row.slaDueAt && row.slaDueAt < now),
      href: "/operations/queues?tab=support",
    });
  }
  for (const row of reportRows) {
    items.push({
      key: `report:${row.id}`,
      kind: "report",
      title: row.listingTitle ?? "Listing report",
      detail: row.details || row.reason,
      status: row.adminStatus,
      priority: null,
      assignedName: null,
      createdAt: row.createdAt,
      overdue: false,
      href: "/operations/queues?tab=reports",
    });
  }

  return items
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
}

export type StaffWorkloadRow = {
  id: string;
  name: string;
  role: string;
  department: string | null;
  lastLoginAt: Date | null;
  moderation: number;
  verification: number;
  support: number;
  total: number;
};

export async function loadStaffWorkload(session: StaffSession): Promise<StaffWorkloadRow[]> {
  if (!sessionCan(session, "staff.view")) return [];
  const scope = listingScopeCondition(session);
  const [staffRows, moderationRows, verificationRows, supportRows] = await Promise.all([
    db.select({
      id: staff.id,
      name: staff.name,
      role: staff.role,
      department: staff.department,
      lastLoginAt: staff.lastLoginAt,
    }).from(staff).where(eq(staff.isActive, true)).orderBy(staff.name),
    db.select({ assignedStaffId: moderationCases.assignedStaffId })
      .from(moderationCases)
      .innerJoin(listings, eq(moderationCases.listingId, listings.id))
      .where(and(eq(moderationCases.status, "pending"), scope)),
    db.select({ assignedStaffId: verificationCases.assignedStaffId })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .where(and(eq(verificationCases.status, "submitted"), scope)),
    db.select({ assignedStaffId: supportTickets.assignedStaffId })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .where(and(eq(supportTickets.status, "open"), scope)),
  ]);

  const counts = new Map<string, { moderation: number; verification: number; support: number }>();
  const bump = (id: string | null, field: "moderation" | "verification" | "support") => {
    if (!id) return;
    const entry = counts.get(id) ?? { moderation: 0, verification: 0, support: 0 };
    entry[field] += 1;
    counts.set(id, entry);
  };
  moderationRows.forEach((row) => bump(row.assignedStaffId, "moderation"));
  verificationRows.forEach((row) => bump(row.assignedStaffId, "verification"));
  supportRows.forEach((row) => bump(row.assignedStaffId, "support"));

  return staffRows.map((row) => {
    const entry = counts.get(row.id) ?? { moderation: 0, verification: 0, support: 0 };
    return {
      ...row,
      ...entry,
      total: entry.moderation + entry.verification + entry.support,
    };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

export type RegionalPerformanceRow = {
  province: string | null;
  district: string | null;
  total: number;
  available: number;
  pending: number;
};

export async function loadRegionalPerformance(session: StaffSession): Promise<RegionalPerformanceRow[]> {
  if (!sessionCan(session, "properties.view")) return [];
  return db.select({
    province: provinces.name,
    district: districts.name,
    total: sql<number>`count(*)::int`,
    available: sql<number>`count(*) filter (where ${listings.status} = 'available')::int`,
    pending: sql<number>`count(*) filter (where ${listings.status} = 'pending')::int`,
  }).from(listings)
    .leftJoin(provinces, eq(listings.provinceCode, provinces.code))
    .leftJoin(districts, eq(listings.districtCode, districts.code))
    .where(listingScopeCondition(session))
    .groupBy(provinces.name, districts.name)
    .orderBy(desc(sql`count(*)`))
    .limit(25);
}

export type OperationsIncidentRow = {
  id: string;
  title: string;
  severity: string;
  status: string;
  affectedArea: string | null;
  assignedName: string | null;
  createdAt: Date;
};

export async function loadOperationsIncidents(session: StaffSession, limit = 10): Promise<OperationsIncidentRow[]> {
  const [rows, staffRows] = await Promise.all([
    db.select({
      id: systemIncidents.id,
      title: systemIncidents.title,
      severity: systemIncidents.severity,
      status: systemIncidents.status,
      affectedArea: systemIncidents.affectedArea,
      assignedStaffId: systemIncidents.assignedStaffId,
      createdAt: systemIncidents.createdAt,
    }).from(systemIncidents).orderBy(desc(systemIncidents.createdAt)).limit(limit),
    sessionCan(session, "staff.view")
      ? db.select({ id: staff.id, name: staff.name }).from(staff)
      : Promise.resolve([]),
  ]);
  const names = new Map(staffRows.map((row) => [row.id, row.name]));
  return rows.map((row) => ({
    ...row,
    assignedName: row.assignedStaffId ? names.get(row.assignedStaffId) ?? null : null,
  }));
}

export type OperationsHistoryRow = {
  id: string;
  action: string;
  actorRole: string | null;
  result: string;
  createdAt: Date;
};

export async function loadOperationsHistory(session: StaffSession, limit = 10): Promise<OperationsHistoryRow[]> {
  if (!sessionCan(session, "audit.view")) return [];
  return db.select({
    id: auditLogs.id,
    action: auditLogs.action,
    actorRole: auditLogs.actorRole,
    result: auditLogs.result,
    createdAt: auditLogs.createdAt,
  }).from(auditLogs)
    .where(auditScopeCondition(session))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}
