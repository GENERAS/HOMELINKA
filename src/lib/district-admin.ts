import { and, desc, eq, inArray, isNotNull, lt, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  auditLogs,
  cells,
  districts,
  listings,
  locationCorrections,
  reports,
  sectors,
  staff,
  staffGeographicScopes,
  supportTickets,
  systemIncidents,
  villages,
  verificationCases,
} from "@/db/schema";
import { hasNationalScope, listingScopeCondition } from "@/lib/access-scope";
import { sessionCan, type StaffSession } from "@/lib/staff-auth";

export type DistrictTone = "teal" | "coral" | "amber" | "gray" | "blue";

export function canAccessDistrictAdmin(session: StaffSession): boolean {
  return (
    session.role === "district_admin" ||
    session.role === "province_admin" ||
    session.role === "national_admin" ||
    session.role === "admin" ||
    session.role === "superadmin" ||
    session.adminLevel === "district"
  );
}

export function districtPermissions(session: StaffSession) {
  return {
    canViewProperties: sessionCan(session, "properties.view"),
    canViewVerification: sessionCan(session, "verification.view"),
    canViewSupport: sessionCan(session, "support.view"),
    canViewStaff: sessionCan(session, "staff.view"),
    canViewAnalytics: sessionCan(session, "analytics.view"),
    canViewAudit: sessionCan(session, "audit.view"),
    canManageLocations: sessionCan(session, "locations.manage"),
  };
}

export function districtScopeLabel(session: StaffSession): string {
  if (hasNationalScope(session)) return "National scope";
  const parts = session.scopes.map((scope) =>
    scope.level === "district"
      ? `District ${scope.districtCode ?? ""}`.trim()
      : `Province ${scope.provinceCode}`,
  );
  return parts.length > 0 ? parts.join(", ") : "No assigned area";
}

export function districtName(session: StaffSession): string {
  if (hasNationalScope(session)) return "All districts";
  const district = session.scopes.find((scope) => scope.level === "district");
  if (district?.districtCode) return `District ${district.districtCode}`;
  const province = session.scopes.find((scope) => scope.level === "province");
  if (province) return `Province ${province.provinceCode}`;
  return "Assigned area";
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

export function statusTone(status: string): DistrictTone {
  if (["available", "approved", "verified", "resolved", "closed", "completed", "active"].includes(status)) return "teal";
  if (["rejected", "failed", "critical", "high", "overdue", "escalated", "suspended", "revoked"].includes(status)) return "coral";
  if (["pending", "submitted", "open", "in_progress", "medium", "waiting", "under_review"].includes(status)) return "amber";
  if (["assigned", "reviewing", "investigating"].includes(status)) return "blue";
  return "gray";
}

function auditScopeCondition(session: StaffSession): SQL | undefined {
  if (hasNationalScope(session)) return undefined;
  const provinceCodes = session.scopes.filter((s) => s.level === "province").map((s) => s.provinceCode);
  const districtCodes = session.scopes.filter((s) => s.level === "district" && s.districtCode != null).map((s) => s.districtCode as number);
  if (provinceCodes.length === 0 && districtCodes.length === 0) return sql`false`;
  return or(
    provinceCodes.length ? inArray(auditLogs.scopeProvince, provinceCodes) : undefined,
    districtCodes.length ? inArray(auditLogs.scopeDistrict, districtCodes) : undefined,
  );
}

export async function locationCodesForScope(provinceCodes: number[], districtCodes: number[]): Promise<string[]> {
  const codes = new Set<string>();
  for (const code of provinceCodes) codes.add(String(code));

  const districtCondition = or(
    provinceCodes.length ? inArray(districts.provinceCode, provinceCodes) : undefined,
    districtCodes.length ? inArray(districts.code, districtCodes) : undefined,
  );
  if (!districtCondition) return [];

  const districtRows = await db.select({
    code: districts.code,
    provinceCode: districts.provinceCode,
  }).from(districts).where(districtCondition);
  for (const row of districtRows) codes.add(String(row.code));

  const scopedDistrictCodes = districtRows.map((row) => row.code);
  if (scopedDistrictCodes.length === 0) return [...codes];

  const sectorRows = await db.select({ code: sectors.code }).from(sectors)
    .where(inArray(sectors.districtCode, scopedDistrictCodes));
  const sectorCodes = sectorRows.map((row) => row.code);
  for (const code of sectorCodes) codes.add(code);

  if (sectorCodes.length === 0) return [...codes];

  const cellRows = await db.select({ code: cells.code }).from(cells)
    .where(inArray(cells.sectorCode, sectorCodes));
  const cellCodes = cellRows.map((row) => row.code);
  for (const code of cellCodes) codes.add(String(code));

  if (cellCodes.length === 0) return [...codes];

  const villageRows = await db.select({ code: villages.code }).from(villages)
    .where(inArray(villages.cellCode, cellCodes));
  for (const row of villageRows) codes.add(String(row.code));

  return [...codes];
}

async function locationScopeCodes(session: StaffSession): Promise<string[] | null> {
  if (hasNationalScope(session)) return null;
  const provinceCodes = session.scopes.filter((s) => s.level === "province").map((s) => s.provinceCode);
  const districtCodes = session.scopes.filter((s) => s.level === "district" && s.districtCode != null).map((s) => s.districtCode as number);
  return locationCodesForScope(provinceCodes, districtCodes);
}

function locationScopeCondition(codes: string[] | null): SQL | undefined {
  if (codes === null) return undefined;
  if (codes.length === 0) return sql`false`;
  return inArray(locationCorrections.locationCode, codes);
}

export type DistrictSummary = {
  totalProperties: number;
  availableProperties: number;
  pendingProperties: number;
  openComplaints: number;
  pendingVerification: number;
  overdueSupport: number;
  openIncidents: number;
  activeLandlords: number;
  staffInScope: number;
  pendingLocationIssues: number;
};

export async function districtSummary(session: StaffSession): Promise<DistrictSummary> {
  const scope = listingScopeCondition(session);
  const perms = districtPermissions(session);
  const [locationCodes, staffIds] = await Promise.all([
    locationScopeCodes(session),
    perms.canViewStaff ? staffScopeIds(session) : Promise.resolve([]),
  ]);
  const locationScope = locationScopeCondition(locationCodes);
  const [totalProps, availableProps, pendingProps, complaints, verification, overdue, incidents, landlords, staffCount, locationIssues] = await Promise.all([
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(scope) : Promise.resolve([{ value: 0 }]),
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(and(eq(listings.status, "available"), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(and(eq(listings.status, "pending"), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewSupport ? db.select({ value: sql<number>`count(*)::int` }).from(reports).innerJoin(listings, eq(reports.listingId, listings.id)).where(and(eq(reports.adminStatus, "open"), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewVerification ? db.select({ value: sql<number>`count(*)::int` }).from(verificationCases).leftJoin(listings, eq(verificationCases.listingId, listings.id)).where(and(inArray(verificationCases.status, ["submitted", "under_review"]), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewSupport ? db.select({ value: sql<number>`count(*)::int` }).from(supportTickets).leftJoin(listings, eq(supportTickets.listingId, listings.id)).where(and(eq(supportTickets.status, "open"), isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date()), scope)) : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(systemIncidents).where(eq(systemIncidents.status, "open")),
    perms.canViewProperties ? db.select({ value: sql<number>`count(distinct ${listings.landlordPhone})::int` }).from(listings).where(and(eq(listings.status, "available"), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewStaff ? db.select({ value: sql<number>`count(*)::int` }).from(staff).where(and(eq(staff.isActive, true), staffIds === null ? undefined : inArray(staff.id, staffIds))) : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(locationCorrections).where(and(eq(locationCorrections.status, "pending"), locationScope)),
  ]);
  return {
    totalProperties: totalProps[0]?.value ?? 0,
    availableProperties: availableProps[0]?.value ?? 0,
    pendingProperties: pendingProps[0]?.value ?? 0,
    openComplaints: complaints[0]?.value ?? 0,
    pendingVerification: verification[0]?.value ?? 0,
    overdueSupport: overdue[0]?.value ?? 0,
    openIncidents: incidents[0]?.value ?? 0,
    activeLandlords: landlords[0]?.value ?? 0,
    staffInScope: staffCount[0]?.value ?? 0,
    pendingLocationIssues: locationIssues[0]?.value ?? 0,
  };
}

export async function loadDistrictProperties(session: StaffSession, limit = 20) {
  if (!sessionCan(session, "properties.view")) return [];
  return db.select({
    id: listings.id,
    title: listings.title,
    status: listings.status,
    propertyType: listings.propertyType,
    districtName: listings.districtName,
    sectorName: listings.sectorName,
    landlordPhone: listings.landlordPhone,
    rentRwf: listings.rentRwf,
    createdAt: listings.createdAt,
  }).from(listings).where(listingScopeCondition(session)).orderBy(desc(listings.createdAt)).limit(limit);
}

export async function loadDistrictComplaints(session: StaffSession, limit = 20) {
  if (!sessionCan(session, "support.view")) return [];
  return db.select({
    id: reports.id,
    reason: reports.reason,
    category: reports.category,
    adminStatus: reports.adminStatus,
    details: reports.details,
    createdAt: reports.createdAt,
    listingTitle: listings.title,
    districtName: listings.districtName,
  }).from(reports)
    .innerJoin(listings, eq(reports.listingId, listings.id))
    .where(and(eq(reports.adminStatus, "open"), listingScopeCondition(session)))
    .orderBy(desc(reports.createdAt))
    .limit(limit);
}

export async function loadDistrictVerification(session: StaffSession, limit = 20) {
  if (!sessionCan(session, "verification.view")) return [];
  return db.select({
    id: verificationCases.id,
    subjectType: verificationCases.subjectType,
    status: verificationCases.status,
    evidenceSummary: verificationCases.evidenceSummary,
    createdAt: verificationCases.createdAt,
    listingTitle: listings.title,
    districtName: listings.districtName,
  }).from(verificationCases)
    .leftJoin(listings, eq(verificationCases.listingId, listings.id))
    .where(and(inArray(verificationCases.status, ["submitted", "under_review", "needs_more_info"]), listingScopeCondition(session)))
    .orderBy(desc(verificationCases.createdAt))
    .limit(limit);
}

export async function loadDistrictLandlords(session: StaffSession, limit = 25) {
  if (!sessionCan(session, "properties.view")) return [];
  return db.select({
    landlordPhone: listings.landlordPhone,
    landlordName: sql<string | null>`max(${listings.landlordName})`,
    totalListings: sql<number>`count(*)::int`,
    availableListings: sql<number>`count(*) filter (where ${listings.status} = 'available')::int`,
    pendingListings: sql<number>`count(*) filter (where ${listings.status} = 'pending')::int`,
    latestCreatedAt: sql<Date>`max(${listings.createdAt})`,
  }).from(listings)
    .where(listingScopeCondition(session))
    .groupBy(listings.landlordPhone)
    .orderBy(desc(sql`max(${listings.createdAt})`))
    .limit(limit);
}

async function staffScopeIds(session: StaffSession): Promise<string[] | null> {
  if (hasNationalScope(session)) return null;
  const districtCodes = session.scopes.filter((s) => s.level === "district" && s.districtCode != null).map((s) => s.districtCode as number);
  const provinceCodes = session.scopes.filter((s) => s.level === "province").map((s) => s.provinceCode);
  if (districtCodes.length === 0 && provinceCodes.length === 0) return [];
  const scopeRows = await db.select({
    staffId: staffGeographicScopes.staffId,
    level: staffGeographicScopes.level,
    provinceCode: staffGeographicScopes.provinceCode,
    districtCode: staffGeographicScopes.districtCode,
  }).from(staffGeographicScopes);
  const ids = scopeRows.filter((s) => {
    const districtCode = s.districtCode;
    const provinceCode = s.provinceCode;
    return (
      (s.level === "district" && districtCode !== null && districtCodes.includes(districtCode)) ||
      (s.level === "province" && provinceCode !== null && provinceCodes.includes(provinceCode))
    );
  }).map((s) => s.staffId);
  return [...new Set([...ids, ...(session.staffId ? [session.staffId] : [])])];
}

export async function loadDistrictStaff(session: StaffSession, limit = 25) {
  if (!sessionCan(session, "staff.view")) return [];
  const scopedIds = await staffScopeIds(session);
  const rows = await db.select({
    id: staff.id,
    name: staff.name,
    role: staff.role,
    department: staff.department,
    adminLevel: staff.adminLevel,
    isActive: staff.isActive,
    lastLoginAt: staff.lastLoginAt,
  }).from(staff)
    .where(scopedIds === null ? undefined : inArray(staff.id, scopedIds))
    .orderBy(desc(staff.isActive), staff.name)
    .limit(limit);
  return rows;
}

export async function loadDistrictLocationIssues(session: StaffSession, limit = 20) {
  const locationScope = locationScopeCondition(await locationScopeCodes(session));
  return db.select({
    id: locationCorrections.id,
    locationLevel: locationCorrections.locationLevel,
    locationCode: locationCorrections.locationCode,
    currentName: locationCorrections.currentName,
    proposedName: locationCorrections.proposedName,
    note: locationCorrections.note,
    status: locationCorrections.status,
    createdAt: locationCorrections.createdAt,
  }).from(locationCorrections)
    .where(and(eq(locationCorrections.status, "pending"), locationScope))
    .orderBy(desc(locationCorrections.createdAt))
    .limit(limit);
}

export async function loadDistrictEscalations(session: StaffSession, limit = 20) {
  const scope = listingScopeCondition(session);
  const [tickets, incidents] = await Promise.all([
    sessionCan(session, "support.view")
      ? db.select({
          id: supportTickets.id,
          ticketNumber: supportTickets.ticketNumber,
          subject: supportTickets.subject,
          priority: supportTickets.priority,
          status: supportTickets.status,
          slaDueAt: supportTickets.slaDueAt,
          createdAt: supportTickets.createdAt,
        }).from(supportTickets)
          .leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(and(eq(supportTickets.status, "open"), or(eq(supportTickets.priority, "high"), and(isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date()))), scope))
          .orderBy(desc(supportTickets.createdAt))
          .limit(limit)
      : Promise.resolve([]),
    db.select({
      id: systemIncidents.id,
      title: systemIncidents.title,
      severity: systemIncidents.severity,
      status: systemIncidents.status,
      affectedArea: systemIncidents.affectedArea,
      createdAt: systemIncidents.createdAt,
    }).from(systemIncidents).where(eq(systemIncidents.status, "open")).orderBy(desc(systemIncidents.createdAt)).limit(limit),
  ]);
  return { tickets, incidents };
}

export async function loadDistrictReports(session: StaffSession) {
  const scope = listingScopeCondition(session);
  const rows = await db.select({
    districtName: listings.districtName,
    provinceName: listings.provinceName,
    total: sql<number>`count(*)::int`,
    available: sql<number>`count(*) filter (where ${listings.status} = 'available')::int`,
    pending: sql<number>`count(*) filter (where ${listings.status} = 'pending')::int`,
    rented: sql<number>`count(*) filter (where ${listings.status} = 'rented')::int`,
  }).from(listings).where(scope)
    .groupBy(listings.districtName, listings.provinceName)
    .orderBy(desc(sql`count(*)`));
  return rows;
}

export type DistrictAlert = { key: string; title: string; detail: string; href: string; tone: DistrictTone; createdAt: Date };

export async function loadDistrictAlerts(session: StaffSession, limit = 20): Promise<DistrictAlert[]> {
  const scope = listingScopeCondition(session);
  const perms = districtPermissions(session);
  const locationScope = locationScopeCondition(await locationScopeCodes(session));
  const [complaints, escalations, pendingVerification, locationIssues] = await Promise.all([
    perms.canViewSupport ? db.select({ id: reports.id, reason: reports.reason, createdAt: reports.createdAt, listingTitle: listings.title }).from(reports).innerJoin(listings, eq(reports.listingId, listings.id)).where(and(eq(reports.adminStatus, "open"), scope)).orderBy(desc(reports.createdAt)).limit(limit) : Promise.resolve([]),
    perms.canViewSupport ? db.select({ id: supportTickets.id, ticketNumber: supportTickets.ticketNumber, subject: supportTickets.subject, slaDueAt: supportTickets.slaDueAt, priority: supportTickets.priority, createdAt: supportTickets.createdAt }).from(supportTickets).leftJoin(listings, eq(supportTickets.listingId, listings.id)).where(and(eq(supportTickets.status, "open"), or(eq(supportTickets.priority, "high"), and(isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date()))), scope)).orderBy(desc(supportTickets.createdAt)).limit(limit) : Promise.resolve([]),
    perms.canViewVerification ? db.select({ id: verificationCases.id, subjectType: verificationCases.subjectType, createdAt: verificationCases.createdAt, listingTitle: listings.title }).from(verificationCases).leftJoin(listings, eq(verificationCases.listingId, listings.id)).where(and(eq(verificationCases.status, "submitted"), scope)).orderBy(desc(verificationCases.createdAt)).limit(limit) : Promise.resolve([]),
    db.select({ id: locationCorrections.id, proposedName: locationCorrections.proposedName, locationLevel: locationCorrections.locationLevel, createdAt: locationCorrections.createdAt }).from(locationCorrections).where(and(eq(locationCorrections.status, "pending"), locationScope)).orderBy(desc(locationCorrections.createdAt)).limit(limit),
  ]);
  const alerts: DistrictAlert[] = [];
  for (const row of complaints) alerts.push({ key: `complaint:${row.id}`, title: `Complaint: ${row.listingTitle ?? "Listing"}`, detail: row.reason, href: "/district/complaints", tone: "amber", createdAt: row.createdAt });
  for (const row of escalations) alerts.push({ key: `ticket:${row.id}`, title: `${row.ticketNumber}: ${row.subject}`, detail: row.priority === "high" ? "High priority escalation" : "SLA overdue", href: "/district/escalations", tone: "coral", createdAt: row.createdAt });
  for (const row of pendingVerification) alerts.push({ key: `verification:${row.id}`, title: `Verification: ${row.listingTitle ?? row.subjectType}`, detail: "Pending verification review", href: "/district/verification", tone: "blue", createdAt: row.createdAt });
  for (const row of locationIssues) alerts.push({ key: `location:${row.id}`, title: `Location issue: ${row.proposedName}`, detail: `${row.locationLevel} correction pending`, href: "/district/issues", tone: "gray", createdAt: row.createdAt });
  return alerts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit);
}

export async function loadDistrictAudit(session: StaffSession, limit = 20) {
  if (!sessionCan(session, "audit.view")) return [];
  return db.select({
    id: auditLogs.id,
    action: auditLogs.action,
    actorRole: auditLogs.actorRole,
    result: auditLogs.result,
    createdAt: auditLogs.createdAt,
  }).from(auditLogs).where(auditScopeCondition(session)).orderBy(desc(auditLogs.createdAt)).limit(limit);
}
