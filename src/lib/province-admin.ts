import { and, desc, eq, inArray, isNotNull, lt, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  auditLogs,
  districts,
  listings,
  locationCorrections,
  reports,
  staff,
  staffGeographicScopes,
  supportTickets,
  systemIncidents,
  verificationCases,
} from "@/db/schema";
import { hasNationalScope } from "@/lib/access-scope";
import {
  formatDate,
  formatRelative,
  locationCodesForScope,
  statusTone,
  type DistrictTone,
} from "@/lib/district-admin";
import { sessionCan, type StaffSession } from "@/lib/staff-auth";

export { formatDate, formatRelative, statusTone };
export type ProvinceTone = DistrictTone;

export function canAccessProvinceAdmin(session: StaffSession): boolean {
  return (
    session.role === "province_admin" ||
    session.role === "national_admin" ||
    session.role === "admin" ||
    session.role === "superadmin" ||
    session.adminLevel === "province"
  );
}

export function provincePermissions(session: StaffSession) {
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

export function provinceCodes(session: StaffSession): number[] {
  return [...new Set(session.scopes.map((scope) => scope.provinceCode))];
}

export function provinceScopeLabel(session: StaffSession): string {
  if (hasNationalScope(session)) return "National scope";
  const codes = provinceCodes(session);
  return codes.length > 0 ? codes.map((code) => `Province ${code}`).join(", ") : "No assigned province";
}

export function provinceScopeCondition(session: StaffSession): SQL | undefined {
  if (hasNationalScope(session)) return undefined;
  const codes = provinceCodes(session);
  if (codes.length === 0) return sql`false`;
  return inArray(listings.provinceCode, codes);
}

function locationScopeCondition(codes: string[] | null): SQL | undefined {
  if (codes === null) return undefined;
  if (codes.length === 0) return sql`false`;
  return inArray(locationCorrections.locationCode, codes);
}

async function provinceLocationCodes(session: StaffSession): Promise<string[] | null> {
  if (hasNationalScope(session)) return null;
  return locationCodesForScope(provinceCodes(session), []);
}

async function districtAdminStaffIds(session: StaffSession): Promise<string[] | null> {
  if (hasNationalScope(session)) return null;
  const codes = provinceCodes(session);
  if (codes.length === 0) return [];
  const scopeRows = await db.select({
    staffId: staffGeographicScopes.staffId,
    provinceCode: staffGeographicScopes.provinceCode,
  }).from(staffGeographicScopes)
    .where(inArray(staffGeographicScopes.provinceCode, codes));
  return [...new Set(scopeRows.map((row) => row.staffId))];
}

export type ProvinceSummary = {
  totalProperties: number;
  availableProperties: number;
  pendingProperties: number;
  districtCount: number;
  openComplaints: number;
  pendingVerification: number;
  overdueSupport: number;
  openIncidents: number;
  activeLandlords: number;
  districtAdminsInScope: number;
  pendingLocationIssues: number;
};

export async function provinceSummary(session: StaffSession): Promise<ProvinceSummary> {
  const scope = provinceScopeCondition(session);
  const perms = provincePermissions(session);
  const [locationCodes, adminIds] = await Promise.all([
    provinceLocationCodes(session),
    perms.canViewStaff ? districtAdminStaffIds(session) : Promise.resolve([]),
  ]);
  const locationScope = locationScopeCondition(locationCodes);
  const [totalProps, availableProps, pendingProps, districtCount, complaints, verification, overdue, incidents, landlords, adminCount, locationIssues] = await Promise.all([
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(scope) : Promise.resolve([{ value: 0 }]),
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(and(eq(listings.status, "available"), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(and(eq(listings.status, "pending"), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewProperties ? db.select({ value: sql<number>`count(distinct ${listings.districtCode})::int` }).from(listings).where(scope) : Promise.resolve([{ value: 0 }]),
    perms.canViewSupport ? db.select({ value: sql<number>`count(*)::int` }).from(reports).innerJoin(listings, eq(reports.listingId, listings.id)).where(and(eq(reports.adminStatus, "open"), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewVerification ? db.select({ value: sql<number>`count(*)::int` }).from(verificationCases).leftJoin(listings, eq(verificationCases.listingId, listings.id)).where(and(inArray(verificationCases.status, ["submitted", "under_review"]), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewSupport ? db.select({ value: sql<number>`count(*)::int` }).from(supportTickets).leftJoin(listings, eq(supportTickets.listingId, listings.id)).where(and(eq(supportTickets.status, "open"), isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date()), scope)) : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(systemIncidents).where(eq(systemIncidents.status, "open")),
    perms.canViewProperties ? db.select({ value: sql<number>`count(distinct ${listings.landlordPhone})::int` }).from(listings).where(and(eq(listings.status, "available"), scope)) : Promise.resolve([{ value: 0 }]),
    perms.canViewStaff ? db.select({ value: sql<number>`count(*)::int` }).from(staff).where(and(inArray(staff.role, ["district_admin", "province_admin"]), adminIds === null ? undefined : inArray(staff.id, adminIds))) : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(locationCorrections).where(and(eq(locationCorrections.status, "pending"), locationScope)),
  ]);
  return {
    totalProperties: totalProps[0]?.value ?? 0,
    availableProperties: availableProps[0]?.value ?? 0,
    pendingProperties: pendingProps[0]?.value ?? 0,
    districtCount: districtCount[0]?.value ?? 0,
    openComplaints: complaints[0]?.value ?? 0,
    pendingVerification: verification[0]?.value ?? 0,
    overdueSupport: overdue[0]?.value ?? 0,
    openIncidents: incidents[0]?.value ?? 0,
    activeLandlords: landlords[0]?.value ?? 0,
    districtAdminsInScope: adminCount[0]?.value ?? 0,
    pendingLocationIssues: locationIssues[0]?.value ?? 0,
  };
}

export async function loadDistrictComparison(session: StaffSession) {
  if (!sessionCan(session, "analytics.view") && !sessionCan(session, "properties.view")) return [];
  return db.select({
    provinceName: listings.provinceName,
    provinceCode: listings.provinceCode,
    districtName: listings.districtName,
    districtCode: listings.districtCode,
    total: sql<number>`count(*)::int`,
    available: sql<number>`count(*) filter (where ${listings.status} = 'available')::int`,
    pending: sql<number>`count(*) filter (where ${listings.status} = 'pending')::int`,
    rented: sql<number>`count(*) filter (where ${listings.status} = 'rented')::int`,
  }).from(listings)
    .where(provinceScopeCondition(session))
    .groupBy(listings.provinceName, listings.provinceCode, listings.districtName, listings.districtCode)
    .orderBy(desc(sql`count(*)`))
    .limit(80);
}

export async function loadProvinceProperties(session: StaffSession, limit = 60) {
  if (!sessionCan(session, "properties.view")) return [];
  return db.select({
    id: listings.id,
    title: listings.title,
    status: listings.status,
    propertyType: listings.propertyType,
    provinceName: listings.provinceName,
    districtName: listings.districtName,
    landlordPhone: listings.landlordPhone,
    rentRwf: listings.rentRwf,
    createdAt: listings.createdAt,
  }).from(listings)
    .where(provinceScopeCondition(session))
    .orderBy(desc(listings.createdAt))
    .limit(limit);
}

export async function loadProvinceLandlords(session: StaffSession, limit = 40) {
  if (!sessionCan(session, "properties.view")) return [];
  return db.select({
    landlordPhone: listings.landlordPhone,
    landlordName: sql<string | null>`max(${listings.landlordName})`,
    totalListings: sql<number>`count(*)::int`,
    availableListings: sql<number>`count(*) filter (where ${listings.status} = 'available')::int`,
    pendingListings: sql<number>`count(*) filter (where ${listings.status} = 'pending')::int`,
    latestCreatedAt: sql<Date>`max(${listings.createdAt})`,
  }).from(listings)
    .where(provinceScopeCondition(session))
    .groupBy(listings.landlordPhone)
    .orderBy(desc(sql`max(${listings.createdAt})`))
    .limit(limit);
}

export async function loadProvinceComplaints(session: StaffSession, limit = 60) {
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
    .where(and(eq(reports.adminStatus, "open"), provinceScopeCondition(session)))
    .orderBy(desc(reports.createdAt))
    .limit(limit);
}

export async function loadProvinceVerification(session: StaffSession, limit = 60) {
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
    .where(and(inArray(verificationCases.status, ["submitted", "under_review", "needs_more_info"]), provinceScopeCondition(session)))
    .orderBy(desc(verificationCases.createdAt))
    .limit(limit);
}

export async function loadDistrictAdmins(session: StaffSession, limit = 40) {
  if (!sessionCan(session, "staff.view")) return [];
  const scopedIds = await districtAdminStaffIds(session);
  return db.select({
    id: staff.id,
    name: staff.name,
    role: staff.role,
    department: staff.department,
    adminLevel: staff.adminLevel,
    isActive: staff.isActive,
    lastLoginAt: staff.lastLoginAt,
  }).from(staff)
    .where(and(inArray(staff.role, ["district_admin", "province_admin"]), scopedIds === null ? undefined : inArray(staff.id, scopedIds)))
    .orderBy(desc(staff.isActive), staff.name)
    .limit(limit);
}

export async function loadProvinceLocationIssues(session: StaffSession, limit = 40) {
  const locationScope = locationScopeCondition(await provinceLocationCodes(session));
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

export async function loadProvinceEscalations(session: StaffSession, limit = 40) {
  const scope = provinceScopeCondition(session);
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

export type ProvinceAlert = { key: string; title: string; detail: string; href: string; tone: ProvinceTone; createdAt: Date };

export async function loadProvinceAlerts(session: StaffSession, limit = 40): Promise<ProvinceAlert[]> {
  const scope = provinceScopeCondition(session);
  const perms = provincePermissions(session);
  const locationScope = locationScopeCondition(await provinceLocationCodes(session));
  const [complaints, escalations, pendingVerification, locationIssues] = await Promise.all([
    perms.canViewSupport ? db.select({ id: reports.id, reason: reports.reason, createdAt: reports.createdAt, listingTitle: listings.title }).from(reports).innerJoin(listings, eq(reports.listingId, listings.id)).where(and(eq(reports.adminStatus, "open"), scope)).orderBy(desc(reports.createdAt)).limit(limit) : Promise.resolve([]),
    perms.canViewSupport ? db.select({ id: supportTickets.id, ticketNumber: supportTickets.ticketNumber, subject: supportTickets.subject, slaDueAt: supportTickets.slaDueAt, priority: supportTickets.priority, createdAt: supportTickets.createdAt }).from(supportTickets).leftJoin(listings, eq(supportTickets.listingId, listings.id)).where(and(eq(supportTickets.status, "open"), or(eq(supportTickets.priority, "high"), and(isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date()))), scope)).orderBy(desc(supportTickets.createdAt)).limit(limit) : Promise.resolve([]),
    perms.canViewVerification ? db.select({ id: verificationCases.id, subjectType: verificationCases.subjectType, createdAt: verificationCases.createdAt, listingTitle: listings.title }).from(verificationCases).leftJoin(listings, eq(verificationCases.listingId, listings.id)).where(and(eq(verificationCases.status, "submitted"), scope)).orderBy(desc(verificationCases.createdAt)).limit(limit) : Promise.resolve([]),
    db.select({ id: locationCorrections.id, proposedName: locationCorrections.proposedName, locationLevel: locationCorrections.locationLevel, createdAt: locationCorrections.createdAt }).from(locationCorrections).where(and(eq(locationCorrections.status, "pending"), locationScope)).orderBy(desc(locationCorrections.createdAt)).limit(limit),
  ]);
  const alerts: ProvinceAlert[] = [];
  for (const row of complaints) alerts.push({ key: `complaint:${row.id}`, title: `Complaint: ${row.listingTitle ?? "Listing"}`, detail: row.reason, href: "/province/complaints", tone: "amber", createdAt: row.createdAt });
  for (const row of escalations) alerts.push({ key: `ticket:${row.id}`, title: `${row.ticketNumber}: ${row.subject}`, detail: row.priority === "high" ? "High priority escalation" : "SLA overdue", href: "/province/escalations", tone: "coral", createdAt: row.createdAt });
  for (const row of pendingVerification) alerts.push({ key: `verification:${row.id}`, title: `Verification: ${row.listingTitle ?? row.subjectType}`, detail: "Pending verification review", href: "/province/verification", tone: "blue", createdAt: row.createdAt });
  for (const row of locationIssues) alerts.push({ key: `location:${row.id}`, title: `Location issue: ${row.proposedName}`, detail: `${row.locationLevel} correction pending`, href: "/province/issues", tone: "gray", createdAt: row.createdAt });
  return alerts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit);
}

export async function loadProvinceAudit(session: StaffSession, limit = 20) {
  if (!sessionCan(session, "audit.view")) return [];
  const scope = hasNationalScope(session) ? undefined : inArray(auditLogs.scopeProvince, provinceCodes(session));
  return db.select({
    id: auditLogs.id,
    action: auditLogs.action,
    actorRole: auditLogs.actorRole,
    result: auditLogs.result,
    createdAt: auditLogs.createdAt,
  }).from(auditLogs).where(scope).orderBy(desc(auditLogs.createdAt)).limit(limit);
}

export async function provinceDistrictRows(session: StaffSession) {
  return db.select({ code: districts.code, name: districts.name, provinceCode: districts.provinceCode })
    .from(districts)
    .where(hasNationalScope(session) ? undefined : inArray(districts.provinceCode, provinceCodes(session)))
    .orderBy(districts.name);
}
