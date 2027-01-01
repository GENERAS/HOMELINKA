import { desc, eq, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { auditLogs, billingTransactions, blockedPhones, investigationCases, listings, reports, systemIncidents, unlocks, users } from "@/db/schema";
import { sessionCan, type StaffSession } from "@/lib/staff-auth";

export { formatDate, formatRelative, statusTone, type MarketingTone as SecurityTone } from "@/lib/marketing";

export function canAccessSecurity(session: StaffSession): boolean {
  return session.role === "security" || session.role === "admin" || session.role === "superadmin" || sessionCan(session, "users.suspend") || sessionCan(session, "audit.view");
}

export function securityPermissions(session: StaffSession) {
  return {
    canViewUsers: sessionCan(session, "users.view"),
    canSuspendUsers: sessionCan(session, "users.suspend"),
    canViewProperties: sessionCan(session, "properties.view"),
    canSuspendProperties: sessionCan(session, "properties.suspend"),
    canViewAudit: sessionCan(session, "audit.view"),
    canExportAudit: sessionCan(session, "audit.export"),
  };
}

export function securityScopeLabel(): string { return "Security and fraud investigation"; }

export async function securitySummary() {
  const [openCases, blocked, flaggedListings, failedUnlocks, openFraudReports, openIncidents] = await Promise.all([
    db.select({ value: sql<number>`count(*)::int` }).from(investigationCases).where(sql`${investigationCases.status} <> 'closed'`),
    db.select({ value: sql<number>`count(*)::int` }).from(blockedPhones),
    db.select({ value: sql<number>`count(*)::int` }).from(listings).where(eq(listings.flagged, true)),
    db.select({ value: sql<number>`count(*)::int` }).from(unlocks).where(eq(unlocks.status, "failed")),
    db.select({ value: sql<number>`count(*)::int` }).from(reports).where(eq(reports.adminStatus, "open")),
    db.select({ value: sql<number>`count(*)::int` }).from(systemIncidents).where(sql`${systemIncidents.status} <> 'resolved'`),
  ]);
  return { openCases: openCases[0]?.value ?? 0, blockedPhones: blocked[0]?.value ?? 0, flaggedListings: flaggedListings[0]?.value ?? 0, failedUnlocks: failedUnlocks[0]?.value ?? 0, openFraudReports: openFraudReports[0]?.value ?? 0, openIncidents: openIncidents[0]?.value ?? 0 };
}

export async function loadSuspiciousAccounts() {
  return db.select({ id: users.id, phoneNumber: users.phoneNumber, fullName: users.fullName, email: users.email, status: users.status, suspendedAt: users.suspendedAt, createdAt: users.createdAt }).from(users).where(sql`${users.status} in ('suspended','restricted')`).orderBy(desc(users.updatedAt)).limit(100);
}
export async function loadSuspiciousListings() {
  return db.select({ id: listings.id, title: listings.title, status: listings.status, landlordName: listings.landlordName, landlordPhone: listings.landlordPhone, flagged: listings.flagged, flagReason: listings.flagReason, createdAt: listings.createdAt }).from(listings).where(or(eq(listings.flagged, true), sql`${listings.status} in ('suspended','under_review','requires_correction')`)).orderBy(desc(listings.createdAt)).limit(100);
}
export async function loadSuspiciousPayments() {
  const [failed, billing] = await Promise.all([
    db.select({ id: unlocks.id, seekerPhone: unlocks.seekerPhone, amountRwf: unlocks.amountRwf, status: unlocks.status, failureReason: unlocks.failureReason, providerStatus: unlocks.providerStatus, createdAt: unlocks.createdAt }).from(unlocks).where(sql`${unlocks.status} in ('failed','pending')`).orderBy(desc(unlocks.createdAt)).limit(100),
    db.select({ id: billingTransactions.id, reference: billingTransactions.reference, purpose: billingTransactions.purpose, amountRwf: billingTransactions.amountRwf, status: billingTransactions.status, failureReason: billingTransactions.failureReason, createdAt: billingTransactions.createdAt }).from(billingTransactions).where(sql`${billingTransactions.status} in ('failed','pending')`).orderBy(desc(billingTransactions.createdAt)).limit(100),
  ]);
  return { failed, billing };
}
export async function loadReportedFraud() {
  return db.select({ id: reports.id, seekerPhone: reports.seekerPhone, reason: reports.reason, adminStatus: reports.adminStatus, category: reports.category, details: reports.details, createdAt: reports.createdAt, listingTitle: listings.title }).from(reports).leftJoin(listings, eq(reports.listingId, listings.id)).orderBy(desc(reports.createdAt)).limit(100);
}
export async function loadInvestigationQueue() {
  return db.select({ id: investigationCases.id, caseNumber: investigationCases.caseNumber, subjectType: investigationCases.subjectType, subjectId: investigationCases.subjectId, category: investigationCases.category, priority: investigationCases.priority, status: investigationCases.status, summary: investigationCases.summary, resolution: investigationCases.resolution, createdAt: investigationCases.createdAt, updatedAt: investigationCases.updatedAt }).from(investigationCases).orderBy(desc(investigationCases.updatedAt)).limit(150);
}
export async function loadRelatedEntities() {
  return db.select({ phone: listings.landlordPhone, name: listings.landlordName, listingsCount: sql<number>`count(*)::int`, flaggedCount: sql<number>`count(*) filter (where ${listings.flagged} = true)::int` }).from(listings).where(sql`${listings.landlordPhone} is not null and ${listings.landlordPhone} <> ''`).groupBy(listings.landlordPhone, listings.landlordName).having(sql`count(*) > 1 or count(*) filter (where ${listings.flagged} = true) > 0`).orderBy(desc(sql`count(*)`)).limit(100);
}
export async function loadEvidence() {
  return db.select({ id: reports.id, listingTitle: listings.title, reason: reports.reason, evidence: reports.evidence, details: reports.details, adminStatus: reports.adminStatus, createdAt: reports.createdAt }).from(reports).leftJoin(listings, eq(reports.listingId, listings.id)).where(sql`${reports.evidence} is not null or ${reports.details} is not null`).orderBy(desc(reports.createdAt)).limit(100);
}
export async function loadEscalations() {
  return db.select({ id: investigationCases.id, caseNumber: investigationCases.caseNumber, subjectType: investigationCases.subjectType, priority: investigationCases.priority, status: investigationCases.status, summary: investigationCases.summary, updatedAt: investigationCases.updatedAt }).from(investigationCases).where(sql`${investigationCases.priority} in ('high','critical') or ${investigationCases.status} in ('escalated','open')`).orderBy(desc(investigationCases.updatedAt)).limit(100);
}
export async function loadRestrictions() {
  const [blocked, restrictedUsers, suspendedListings] = await Promise.all([
    db.select({ phoneNumber: blockedPhones.phoneNumber, reason: blockedPhones.reason, blockedAt: blockedPhones.blockedAt }).from(blockedPhones).orderBy(desc(blockedPhones.blockedAt)).limit(100),
    db.select({ id: users.id, phoneNumber: users.phoneNumber, fullName: users.fullName, status: users.status, suspendedAt: users.suspendedAt }).from(users).where(sql`${users.status} in ('suspended','restricted')`).orderBy(desc(users.updatedAt)).limit(100),
    db.select({ id: listings.id, title: listings.title, landlordPhone: listings.landlordPhone, status: listings.status, updatedAt: listings.createdAt }).from(listings).where(eq(listings.status, "suspended")).orderBy(desc(listings.createdAt)).limit(100),
  ]);
  return { blocked, restrictedUsers, suspendedListings };
}
export async function loadOutcomes() {
  return db.select({ id: investigationCases.id, caseNumber: investigationCases.caseNumber, subjectType: investigationCases.subjectType, status: investigationCases.status, priority: investigationCases.priority, resolution: investigationCases.resolution, closedAt: investigationCases.closedAt, updatedAt: investigationCases.updatedAt }).from(investigationCases).where(sql`${investigationCases.status} = 'closed' or ${investigationCases.resolution} is not null`).orderBy(desc(investigationCases.updatedAt)).limit(100);
}
export async function loadSecurityIncidents() {
  return db.select({ id: systemIncidents.id, title: systemIncidents.title, description: systemIncidents.description, severity: systemIncidents.severity, status: systemIncidents.status, affectedArea: systemIncidents.affectedArea, createdAt: systemIncidents.createdAt, resolvedAt: systemIncidents.resolvedAt }).from(systemIncidents).orderBy(desc(systemIncidents.createdAt)).limit(100);
}
export async function loadSecurityAudit() {
  return db.select({ id: auditLogs.id, actor: auditLogs.actor, actorRole: auditLogs.actorRole, action: auditLogs.action, entityType: auditLogs.entityType, entityId: auditLogs.entityId, result: auditLogs.result, reason: auditLogs.reason, createdAt: auditLogs.createdAt }).from(auditLogs).where(sql`${auditLogs.action} like '%suspend%' or ${auditLogs.action} like '%ban%' or ${auditLogs.action} like '%investigation%' or ${auditLogs.action} like '%incident%' or ${auditLogs.action} like '%refund%' or ${auditLogs.action} like '%restrict%'`).orderBy(desc(auditLogs.createdAt)).limit(200);
}
