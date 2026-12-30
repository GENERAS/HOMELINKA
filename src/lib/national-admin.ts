import { and, desc, eq, inArray, isNotNull, lt, or, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  announcements,
  auditLogs,
  districts,
  featureFlags,
  listings,
  locationCorrections,
  platformSettings,
  provinces,
  reports,
  searchEvents,
  staff,
  staffGeographicScopes,
  supportTickets,
  systemIncidents,
  termsAcceptances,
  verificationCases,
} from "@/db/schema";
import { hasNationalScope } from "@/lib/access-scope";
import {
  formatDate,
  formatRelative,
  statusTone,
  type DistrictTone,
} from "@/lib/district-admin";
import { sessionCan, type StaffSession } from "@/lib/staff-auth";

export { formatDate, formatRelative, statusTone };
export type NationalTone = DistrictTone;

export function canAccessNationalAdmin(session: StaffSession): boolean {
  return (
    hasNationalScope(session) ||
    session.role === "national_admin" ||
    session.role === "admin" ||
    session.role === "superadmin"
  );
}

export function nationalPermissions(session: StaffSession) {
  return {
    canViewProperties: sessionCan(session, "properties.view"),
    canViewVerification: sessionCan(session, "verification.view"),
    canViewSupport: sessionCan(session, "support.view"),
    canViewStaff: sessionCan(session, "staff.view"),
    canViewAnalytics: sessionCan(session, "analytics.view"),
    canViewAudit: sessionCan(session, "audit.view"),
    canManageLocations: sessionCan(session, "locations.manage"),
    canViewSettings: sessionCan(session, "settings.view"),
  };
}

export function nationalScopeLabel(session: StaffSession): string {
  return hasNationalScope(session) ? "Nationwide" : "National oversight";
}

export type NationalSummary = {
  totalProperties: number;
  availableProperties: number;
  pendingProperties: number;
  provinceCount: number;
  districtCount: number;
  activeLandlords: number;
  openComplaints: number;
  pendingVerification: number;
  overdueSupport: number;
  openIncidents: number;
  pendingLocationIssues: number;
  staffInScope: number;
};

export async function nationalSummary(session: StaffSession): Promise<NationalSummary> {
  const perms = nationalPermissions(session);
  const [totalProps, availableProps, pendingProps, provinceCount, districtCount, landlords, complaints, verification, overdue, incidents, locationIssues, staffCount] = await Promise.all([
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings) : Promise.resolve([{ value: 0 }]),
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(eq(listings.status, "available")) : Promise.resolve([{ value: 0 }]),
    perms.canViewProperties ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(eq(listings.status, "pending")) : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(provinces),
    db.select({ value: sql<number>`count(*)::int` }).from(districts),
    perms.canViewProperties ? db.select({ value: sql<number>`count(distinct ${listings.landlordPhone})::int` }).from(listings).where(eq(listings.status, "available")) : Promise.resolve([{ value: 0 }]),
    perms.canViewSupport ? db.select({ value: sql<number>`count(*)::int` }).from(reports).where(eq(reports.adminStatus, "open")) : Promise.resolve([{ value: 0 }]),
    perms.canViewVerification ? db.select({ value: sql<number>`count(*)::int` }).from(verificationCases).where(inArray(verificationCases.status, ["submitted", "under_review"])) : Promise.resolve([{ value: 0 }]),
    perms.canViewSupport ? db.select({ value: sql<number>`count(*)::int` }).from(supportTickets).where(and(eq(supportTickets.status, "open"), isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date()))) : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(systemIncidents).where(eq(systemIncidents.status, "open")),
    db.select({ value: sql<number>`count(*)::int` }).from(locationCorrections).where(eq(locationCorrections.status, "pending")),
    perms.canViewStaff ? db.select({ value: sql<number>`count(*)::int` }).from(staff).where(eq(staff.isActive, true)) : Promise.resolve([{ value: 0 }]),
  ]);
  return {
    totalProperties: totalProps[0]?.value ?? 0,
    availableProperties: availableProps[0]?.value ?? 0,
    pendingProperties: pendingProps[0]?.value ?? 0,
    provinceCount: provinceCount[0]?.value ?? 0,
    districtCount: districtCount[0]?.value ?? 0,
    activeLandlords: landlords[0]?.value ?? 0,
    openComplaints: complaints[0]?.value ?? 0,
    pendingVerification: verification[0]?.value ?? 0,
    overdueSupport: overdue[0]?.value ?? 0,
    openIncidents: incidents[0]?.value ?? 0,
    pendingLocationIssues: locationIssues[0]?.value ?? 0,
    staffInScope: staffCount[0]?.value ?? 0,
  };
}

export async function loadProvincePerformance() {
  return db.select({
    provinceCode: listings.provinceCode,
    provinceName: listings.provinceName,
    total: sql<number>`count(*)::int`,
    available: sql<number>`count(*) filter (where ${listings.status} = 'available')::int`,
    pending: sql<number>`count(*) filter (where ${listings.status} = 'pending')::int`,
    rented: sql<number>`count(*) filter (where ${listings.status} = 'rented')::int`,
  }).from(listings)
    .groupBy(listings.provinceCode, listings.provinceName)
    .orderBy(desc(sql`count(*)`));
}

export async function loadDistrictPerformance() {
  return db.select({
    provinceCode: listings.provinceCode,
    provinceName: listings.provinceName,
    districtCode: listings.districtCode,
    districtName: listings.districtName,
    total: sql<number>`count(*)::int`,
    available: sql<number>`count(*) filter (where ${listings.status} = 'available')::int`,
    pending: sql<number>`count(*) filter (where ${listings.status} = 'pending')::int`,
    rented: sql<number>`count(*) filter (where ${listings.status} = 'rented')::int`,
  }).from(listings)
    .groupBy(listings.provinceCode, listings.provinceName, listings.districtCode, listings.districtName)
    .orderBy(desc(sql`count(*)`))
    .limit(80);
}

export async function loadMarketplaceActivity() {
  const [recentListings, recentSearches] = await Promise.all([
    db.select({
      id: listings.id,
      title: listings.title,
      status: listings.status,
      provinceName: listings.provinceName,
      districtName: listings.districtName,
      createdAt: listings.createdAt,
    }).from(listings).orderBy(desc(listings.createdAt)).limit(10),
    db.select({
      id: searchEvents.id,
      query: searchEvents.query,
      propertyType: searchEvents.propertyType,
      provinceCode: searchEvents.provinceCode,
      resultCount: searchEvents.resultCount,
      createdAt: searchEvents.createdAt,
    }).from(searchEvents).orderBy(desc(searchEvents.createdAt)).limit(10),
  ]);
  return { recentListings, recentSearches };
}

export async function loadNationalEscalations() {
  const [tickets, incidents] = await Promise.all([
    db.select({
      id: supportTickets.id,
      ticketNumber: supportTickets.ticketNumber,
      subject: supportTickets.subject,
      priority: supportTickets.priority,
      status: supportTickets.status,
      slaDueAt: supportTickets.slaDueAt,
      createdAt: supportTickets.createdAt,
    }).from(supportTickets)
      .where(and(eq(supportTickets.status, "open"), or(eq(supportTickets.priority, "high"), and(isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date())))))
      .orderBy(desc(supportTickets.createdAt))
      .limit(40),
    db.select({
      id: systemIncidents.id,
      title: systemIncidents.title,
      severity: systemIncidents.severity,
      status: systemIncidents.status,
      affectedArea: systemIncidents.affectedArea,
      createdAt: systemIncidents.createdAt,
    }).from(systemIncidents).where(eq(systemIncidents.status, "open")).orderBy(desc(systemIncidents.createdAt)).limit(40),
  ]);
  return { tickets, incidents };
}

export async function loadRegionalOversight(session: StaffSession) {
  if (!sessionCan(session, "staff.view")) return [];
  const scopes = await db.select({
    staffId: staffGeographicScopes.staffId,
    level: staffGeographicScopes.level,
    provinceCode: staffGeographicScopes.provinceCode,
    districtCode: staffGeographicScopes.districtCode,
  }).from(staffGeographicScopes);
  const scopeByStaff = new Map<string, string[]>();
  for (const row of scopes) {
    const label = row.level === "district" ? `District ${row.districtCode ?? ""}` : `Province ${row.provinceCode}`;
    const list = scopeByStaff.get(row.staffId) ?? [];
    list.push(label);
    scopeByStaff.set(row.staffId, list);
  }
  const rows = await db.select({
    id: staff.id,
    name: staff.name,
    role: staff.role,
    department: staff.department,
    adminLevel: staff.adminLevel,
    isActive: staff.isActive,
    lastLoginAt: staff.lastLoginAt,
  }).from(staff).orderBy(desc(staff.isActive), staff.name).limit(60);
  return rows.map((row) => ({ ...row, scopeLabels: scopeByStaff.get(row.id) ?? [] }));
}

export async function loadPolicyMonitoring() {
  const [settings, flags, announcementsRows, acceptances] = await Promise.all([
    db.select({ key: platformSettings.key, value: platformSettings.value, category: platformSettings.category, updatedAt: platformSettings.updatedAt }).from(platformSettings).orderBy(desc(platformSettings.updatedAt)).limit(20),
    db.select({ key: featureFlags.key, name: featureFlags.name, enabled: featureFlags.enabled, rolloutPct: featureFlags.rolloutPct, updatedAt: featureFlags.updatedAt }).from(featureFlags).orderBy(featureFlags.key).limit(40),
    db.select({ id: announcements.id, title: announcements.title, audience: announcements.audience, status: announcements.status, sentAt: announcements.sentAt, createdAt: announcements.createdAt }).from(announcements).orderBy(desc(announcements.createdAt)).limit(20),
    db.select({ documentType: termsAcceptances.documentType, documentVersion: termsAcceptances.documentVersion, count: sql<number>`count(*)::int` }).from(termsAcceptances).groupBy(termsAcceptances.documentType, termsAcceptances.documentVersion).orderBy(desc(sql`count(*)`)).limit(20),
  ]);
  return { settings, flags, announcements: announcementsRows, acceptances };
}

export type NationalAlert = { key: string; title: string; detail: string; href: string; tone: NationalTone; createdAt: Date };

export async function loadNationalAlerts(): Promise<NationalAlert[]> {
  const [escalations, locationIssues, incidents] = await Promise.all([
    db.select({ id: supportTickets.id, ticketNumber: supportTickets.ticketNumber, subject: supportTickets.subject, priority: supportTickets.priority, createdAt: supportTickets.createdAt }).from(supportTickets)
      .where(and(eq(supportTickets.status, "open"), or(eq(supportTickets.priority, "high"), and(isNotNull(supportTickets.slaDueAt), lt(supportTickets.slaDueAt, new Date())))))
      .orderBy(desc(supportTickets.createdAt)).limit(20),
    db.select({ id: locationCorrections.id, proposedName: locationCorrections.proposedName, locationLevel: locationCorrections.locationLevel, createdAt: locationCorrections.createdAt }).from(locationCorrections)
      .where(eq(locationCorrections.status, "pending")).orderBy(desc(locationCorrections.createdAt)).limit(20),
    db.select({ id: systemIncidents.id, title: systemIncidents.title, severity: systemIncidents.severity, createdAt: systemIncidents.createdAt }).from(systemIncidents)
      .where(eq(systemIncidents.status, "open")).orderBy(desc(systemIncidents.createdAt)).limit(20),
  ]);
  const alerts: NationalAlert[] = [];
  for (const row of escalations) alerts.push({ key: `ticket:${row.id}`, title: `${row.ticketNumber}: ${row.subject}`, detail: row.priority === "high" ? "High priority escalation" : "SLA overdue", href: "/national/escalations", tone: "coral", createdAt: row.createdAt });
  for (const row of incidents) alerts.push({ key: `incident:${row.id}`, title: `Incident: ${row.title}`, detail: `${row.severity} severity`, href: "/national/escalations", tone: "coral", createdAt: row.createdAt });
  for (const row of locationIssues) alerts.push({ key: `location:${row.id}`, title: `Location issue: ${row.proposedName}`, detail: `${row.locationLevel} correction pending`, href: "/national/issues", tone: "gray", createdAt: row.createdAt });
  return alerts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 40);
}

export async function loadNationalAudit(session: StaffSession) {
  if (!sessionCan(session, "audit.view")) return [];
  return db.select({
    id: auditLogs.id,
    action: auditLogs.action,
    actorRole: auditLogs.actorRole,
    result: auditLogs.result,
    scopeProvince: auditLogs.scopeProvince,
    scopeDistrict: auditLogs.scopeDistrict,
    createdAt: auditLogs.createdAt,
  }).from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(30);
}
