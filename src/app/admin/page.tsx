import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import {
  announcements,
  auditLogs,
  billingTransactions,
  cells,
  customRoles,
  districts,
  featureFlags,
  investigationCases,
  landlordOrganizations,
  listings,
  locationCorrections,
  moderationCases,
  notificationTemplates,
  notifications,
  platformSettings,
  provinces,
  refundRequests,
  reports,
  searchEvents,
  sectors,
  staff,
  staffGeographicScopes,
  supportTickets,
  systemIncidents,
  unlocks,
  userRoles,
  users,
  verificationCases,
  villages,
  systemErrors,
} from "@/db/schema";
import { listPricingProducts } from "@/lib/billing/service";
import {
  ADMIN_LEVELS,
  ALL_PERMISSIONS,
  getStaffSession,
  PERMISSION_CATALOG,
  roleLabel,
  sessionCan,
  STAFF_ROLES,
  type StaffSession,
} from "@/lib/staff-auth";
import { hasNationalScope, listingScopeCondition } from "@/lib/access-scope";
import { searchEventScopeCondition } from "@/lib/access-scope";

import { SuperConsole } from "./super-console";
import type { AdminData, DemandRow } from "./types";

function iso(value: Date | null | undefined): string | null {
  return value ? new Date(value).toISOString() : null;
}

async function loadData(session: StaffSession): Promise<AdminData> {
  const national = hasNationalScope(session);
  const canProperties = sessionCan(session, "properties.view");
  const canUsers = sessionCan(session, "users.view") && national;
  const canVerification = sessionCan(session, "verification.view");
  const canSupport = sessionCan(session, "support.view");
  const canFinance =
    sessionCan(session, "payments.view") || sessionCan(session, "refunds.view");
  const canStaff = sessionCan(session, "staff.view") && national;
  const canRoles = sessionCan(session, "roles.view") && national;
  const canAudit = sessionCan(session, "audit.view");
  const canSettings = sessionCan(session, "settings.view") && national;
  const canPricing = sessionCan(session, "settings.view") && national;
  const canLocations = sessionCan(session, "locations.manage") && national;

  const scope = listingScopeCondition(session);
  const searchScope = searchEventScopeCondition(session);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const provinceCodes = session.scopes
    .filter((item) => item.level === "province")
    .map((item) => item.provinceCode);
  const districtCodes = session.scopes
    .filter((item) => item.level === "district" && item.districtCode != null)
    .map((item) => item.districtCode as number);
  const auditScope = national
    ? undefined
    : provinceCodes.length || districtCodes.length
      ? or(
          provinceCodes.length
            ? inArray(auditLogs.scopeProvince, provinceCodes)
            : undefined,
          districtCodes.length
            ? inArray(auditLogs.scopeDistrict, districtCodes)
            : undefined,
        )
      : sql`false`;

  const [
    [userCount],
    [landlordCount],
    [activeCount],
    [pendingCount],
    [openReportCount],
    [verificationCount],
    [ticketCount],
    [refundCount],
    [failedPaymentCount],
    [incidentCount],
    [investigationCount],
    [revenueToday],
    [systemErrorCount],
    [adminControlErrorCount],
    [userFrictionCount],
  ] = await Promise.all([
    canUsers
      ? db.select({ n: sql<number>`count(*)::int` }).from(users)
      : Promise.resolve([{ n: 0 }]),
    canUsers
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(landlordOrganizations)
      : Promise.resolve([{ n: 0 }]),
    canProperties
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(listings)
          .where(and(eq(listings.status, "available"), scope))
      : Promise.resolve([{ n: 0 }]),
    canProperties
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(listings)
          .where(and(eq(listings.status, "pending"), scope))
      : Promise.resolve([{ n: 0 }]),
    canProperties
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(reports)
          .innerJoin(listings, eq(reports.listingId, listings.id))
          .where(and(eq(reports.adminStatus, "open"), scope))
      : Promise.resolve([{ n: 0 }]),
    canVerification
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(verificationCases)
          .leftJoin(listings, eq(verificationCases.listingId, listings.id))
          .where(
            and(
              inArray(verificationCases.status, ["submitted", "under_review"]),
              scope,
            ),
          )
      : Promise.resolve([{ n: 0 }]),
    canSupport
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(supportTickets)
          .leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(
            and(
              inArray(supportTickets.status, ["open", "in_progress", "waiting"]),
              scope,
            ),
          )
      : Promise.resolve([{ n: 0 }]),
    canFinance
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(refundRequests)
          .leftJoin(listings, eq(refundRequests.listingId, listings.id))
          .where(and(eq(refundRequests.status, "pending"), scope))
      : Promise.resolve([{ n: 0 }]),
    canFinance
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(unlocks)
          .innerJoin(listings, eq(unlocks.listingId, listings.id))
          .where(and(eq(unlocks.status, "failed"), scope))
      : Promise.resolve([{ n: 0 }]),
    canSettings
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(systemIncidents)
          .where(inArray(systemIncidents.status, ["open", "investigating"]))
      : Promise.resolve([{ n: 0 }]),
    canUsers
      ? db
          .select({ n: sql<number>`count(*)::int` })
          .from(investigationCases)
          .where(inArray(investigationCases.status, ["open", "investigating"]))
      : Promise.resolve([{ n: 0 }]),
    canFinance
      ? db
          .select({
            total: sql<number>`coalesce(sum(${unlocks.amountRwf}), 0)::int`,
          })
          .from(unlocks)
          .innerJoin(listings, eq(unlocks.listingId, listings.id))
          .where(
            and(
              eq(unlocks.status, "completed"),
              ne(unlocks.paymentMethod, "free_credit"),
              gte(unlocks.createdAt, startOfToday),
              scope,
            ),
          )
      : Promise.resolve([{ total: 0 }]),
    canSettings
      ? db.select({ n: sql<number>`count(*)::int` }).from(systemErrors).where(inArray(systemErrors.status, ["open", "investigating"]))
      : Promise.resolve([{ n: 0 }]),
    canSettings
      ? db.select({ n: sql<number>`count(*)::int` }).from(systemErrors).where(and(inArray(systemErrors.status, ["open", "investigating"]), eq(systemErrors.category, "admin_control")))
      : Promise.resolve([{ n: 0 }]),
    canSettings
      ? db.select({ n: sql<number>`count(*)::int` }).from(systemErrors).where(and(inArray(systemErrors.status, ["open", "investigating"]), inArray(systemErrors.category, ["auth", "navigation", "validation_user_input"])))
      : Promise.resolve([{ n: 0 }]),
    Promise.resolve([{ n: 0 }]),
  ]);

  const userRows = canUsers
    ? await db
        .select({
          id: users.id,
          phoneNumber: users.phoneNumber,
          fullName: users.fullName,
          email: users.email,
          status: users.status,
          adminNotes: users.adminNotes,
          createdAt: users.createdAt,
          roles: sql<string>`coalesce((select string_agg(${userRoles.role}, ',') from ${userRoles} where ${userRoles.userId} = ${users.id}), '')`,
          listingCount:
            sql<number>`(select count(*) from ${listings} where ${listings.landlordUserId} = ${users.id})::int`,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(250)
    : [];

  const landlordRows = canUsers
    ? await db
        .select({
          organizationId: landlordOrganizations.id,
          name: landlordOrganizations.name,
          status: landlordOrganizations.status,
          createdAt: landlordOrganizations.createdAt,
          ownerName: users.fullName,
          ownerPhone: users.phoneNumber,
          ownerUserId: users.id,
          listingCount:
            sql<number>`(select count(*) from ${listings} where ${listings.organizationId} = ${landlordOrganizations.id})::int`,
          verifiedCount:
            sql<number>`(select count(*) from ${listings} where ${listings.organizationId} = ${landlordOrganizations.id} and ${listings.status} = 'available')::int`,
        })
        .from(landlordOrganizations)
        .innerJoin(users, eq(landlordOrganizations.ownerUserId, users.id))
        .orderBy(desc(landlordOrganizations.createdAt))
        .limit(200)
    : [];

  const listingRows = canProperties
    ? await db
        .select({
          id: listings.id,
          title: listings.title,
          neighborhood: listings.neighborhood,
          status: listings.status,
          propertyType: listings.propertyType,
          rentRwf: listings.rentRwf,
          accommodationMode: listings.accommodationMode,
          nightlyRateRwf: listings.nightlyRateRwf,
          landlordName: listings.landlordName,
          landlordPhone: listings.landlordPhone,
          landlordUserId: listings.landlordUserId,
          organizationId: listings.organizationId,
          isFeatured: listings.isFeatured,
          flagged: listings.flagged,
          flagReason: listings.flagReason,
          viewCount: listings.viewCount,
          moderationNote: listings.moderationNote,
          propertyVerifiedAt: listings.propertyVerifiedAt,
          identityVerifiedAt: listings.identityVerifiedAt,
          expiresAt: listings.expiresAt,
          createdAt: listings.createdAt,
        })
        .from(listings)
        .where(scope)
        .orderBy(desc(listings.createdAt))
        .limit(300)
    : [];

  const reportRows = canProperties
    ? await db
        .select({
          id: reports.id,
          listingId: reports.listingId,
          listingTitle: listings.title,
          listingStatus: listings.status,
          seekerPhone: reports.seekerPhone,
          reason: reports.reason,
          adminStatus: reports.adminStatus,
          createdAt: reports.createdAt,
        })
        .from(reports)
        .innerJoin(listings, eq(reports.listingId, listings.id))
        .where(scope)
        .orderBy(desc(reports.createdAt))
        .limit(120)
    : [];

  const moderationRows = canProperties
    ? await db
        .select({
          id: moderationCases.id,
          listingId: moderationCases.listingId,
          listingTitle: listings.title,
          status: moderationCases.status,
          reason: moderationCases.reason,
          notes: moderationCases.notes,
          assignedName: staff.name,
          createdAt: moderationCases.createdAt,
        })
        .from(moderationCases)
        .innerJoin(listings, eq(moderationCases.listingId, listings.id))
        .leftJoin(staff, eq(moderationCases.assignedStaffId, staff.id))
        .where(scope)
        .orderBy(desc(moderationCases.createdAt))
        .limit(120)
    : [];

  const verificationRows = canVerification
    ? await db
        .select({
          id: verificationCases.id,
          listingId: verificationCases.listingId,
          listingTitle: listings.title,
          subjectType: verificationCases.subjectType,
          status: verificationCases.status,
          assignedName: staff.name,
          evidenceSummary: verificationCases.evidenceSummary,
          decisionReason: verificationCases.decisionReason,
          createdAt: verificationCases.createdAt,
        })
        .from(verificationCases)
        .leftJoin(listings, eq(verificationCases.listingId, listings.id))
        .leftJoin(staff, eq(verificationCases.assignedStaffId, staff.id))
        .where(scope)
        .orderBy(desc(verificationCases.createdAt))
        .limit(120)
    : [];

  const supportRows = canSupport
    ? await db
        .select({
          id: supportTickets.id,
          ticketNumber: supportTickets.ticketNumber,
          requesterPhone: supportTickets.requesterPhone,
          category: supportTickets.category,
          subject: supportTickets.subject,
          description: supportTickets.description,
          status: supportTickets.status,
          priority: supportTickets.priority,
          assignedName: staff.name,
          listingTitle: listings.title,
          slaDueAt: supportTickets.slaDueAt,
          createdAt: supportTickets.createdAt,
        })
        .from(supportTickets)
        .leftJoin(listings, eq(supportTickets.listingId, listings.id))
        .leftJoin(staff, eq(supportTickets.assignedStaffId, staff.id))
        .where(scope)
        .orderBy(desc(supportTickets.createdAt))
        .limit(150)
    : [];

  const paymentRows = canFinance
    ? await db
        .select({
          id: unlocks.id,
          seekerPhone: unlocks.seekerPhone,
          listingTitle: listings.title,
          amountRwf: unlocks.amountRwf,
          paymentMethod: unlocks.paymentMethod,
          gatewayReference: unlocks.gatewayReference,
          status: unlocks.status,
          providerStatus: unlocks.providerStatus,
          createdAt: unlocks.createdAt,
        })
        .from(unlocks)
        .innerJoin(listings, eq(unlocks.listingId, listings.id))
        .where(scope)
        .orderBy(desc(unlocks.createdAt))
        .limit(200)
    : [];

  const billingRows = canFinance
    ? await db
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
          paidAt: billingTransactions.paidAt,
          createdAt: billingTransactions.createdAt,
        })
        .from(billingTransactions)
        .orderBy(desc(billingTransactions.createdAt))
        .limit(200)
    : [];

  const refundRows = canFinance
    ? await db
        .select({
          id: refundRequests.id,
          requesterPhone: refundRequests.requesterPhone,
          listingTitle: listings.title,
          amountRwf: refundRequests.amountRwf,
          reason: refundRequests.reason,
          status: refundRequests.status,
          assignedName: staff.name,
          decisionReason: refundRequests.decisionReason,
          createdAt: refundRequests.createdAt,
        })
        .from(refundRequests)
        .leftJoin(listings, eq(refundRequests.listingId, listings.id))
        .leftJoin(staff, eq(refundRequests.assignedStaffId, staff.id))
        .where(scope)
        .orderBy(desc(refundRequests.createdAt))
        .limit(120)
    : [];

  const staffRows = canStaff
    ? await db
        .select({
          id: staff.id,
          name: staff.name,
          identifier: staff.identifier,
          role: staff.role,
          adminLevel: staff.adminLevel,
          department: staff.department,
          isActive: staff.isActive,
          invitationStatus: staff.invitationStatus,
          mfaEnabled: staff.mfaEnabled,
          lastLoginAt: staff.lastLoginAt,
          customRoleId: staff.customRoleId,
          customRoleName: customRoles.name,
          createdAt: staff.createdAt,
        })
        .from(staff)
        .leftJoin(customRoles, eq(staff.customRoleId, customRoles.id))
        .orderBy(asc(staff.name))
    : [];

  const staffScopeRows = canStaff && staffRows.length > 0
    ? await db
        .select({
          staffId: staffGeographicScopes.staffId,
          level: staffGeographicScopes.level,
          provinceCode: staffGeographicScopes.provinceCode,
          provinceName: provinces.name,
          districtCode: staffGeographicScopes.districtCode,
          districtName: districts.name,
        })
        .from(staffGeographicScopes)
        .innerJoin(provinces, eq(staffGeographicScopes.provinceCode, provinces.code))
        .leftJoin(districts, eq(staffGeographicScopes.districtCode, districts.code))
        .where(inArray(staffGeographicScopes.staffId, staffRows.map((row) => row.id)))
    : [];
  const scopeByStaff = new Map<string, typeof staffScopeRows>();
  for (const row of staffScopeRows) {
    const list = scopeByStaff.get(row.staffId) ?? [];
    list.push(row);
    scopeByStaff.set(row.staffId, list);
  }

  const roleRows = canRoles
    ? await db
        .select({
          id: customRoles.id,
          name: customRoles.name,
          description: customRoles.description,
          baseRole: customRoles.baseRole,
          permissions: customRoles.permissions,
          isActive: customRoles.isActive,
        })
        .from(customRoles)
        .orderBy(asc(customRoles.name))
    : [];

  const auditRows = canAudit
    ? await db
        .select({
          id: auditLogs.id,
          actor: auditLogs.actor,
          actorRole: auditLogs.actorRole,
          action: auditLogs.action,
          entityType: auditLogs.entityType,
          entityId: auditLogs.entityId,
          result: auditLogs.result,
          reason: auditLogs.reason,
          metadata: auditLogs.metadata,
          scopeProvince: auditLogs.scopeProvince,
          scopeDistrict: auditLogs.scopeDistrict,
          createdAt: auditLogs.createdAt,
        })
        .from(auditLogs)
        .where(auditScope)
        .orderBy(desc(auditLogs.createdAt))
        .limit(200)
    : [];

  const correctionRows = canLocations
    ? await db
        .select({
          id: locationCorrections.id,
          locationLevel: locationCorrections.locationLevel,
          locationCode: locationCorrections.locationCode,
          currentName: locationCorrections.currentName,
          proposedName: locationCorrections.proposedName,
          note: locationCorrections.note,
          status: locationCorrections.status,
          createdAt: locationCorrections.createdAt,
        })
        .from(locationCorrections)
        .orderBy(desc(locationCorrections.createdAt))
        .limit(100)
    : [];

  const provinceRows = await db
    .select({ code: provinces.code, name: provinces.name })
    .from(provinces)
    .orderBy(asc(provinces.name));
  const districtRows = await db
    .select({
      code: districts.code,
      name: districts.name,
      provinceCode: districts.provinceCode,
    })
    .from(districts)
    .orderBy(asc(districts.name));
  const [[sectorCount], [cellCount], [villageCount]] = canLocations
    ? await Promise.all([
        db.select({ n: sql<number>`count(*)::int` }).from(sectors),
        db.select({ n: sql<number>`count(*)::int` }).from(cells),
        db.select({ n: sql<number>`count(*)::int` }).from(villages),
      ])
    : [[{ n: 0 }], [{ n: 0 }], [{ n: 0 }]];

  const pricingRows = canPricing
    ? (await listPricingProducts(false)).map((row) => ({
        id: row.id,
        key: row.key,
        name: row.name,
        description: row.description,
        category: row.category,
        kind: row.kind,
        billingInterval: row.billingInterval,
        currency: row.currency,
        unitAmountMinor: row.unitAmountMinor,
        isQuoteBased: row.isQuoteBased,
        startingAt: row.startingAt,
        active: row.active,
        displayOrder: row.displayOrder,
        deliverables: row.deliverablesList,
        exclusions: row.exclusionsList,
        entitlements: row.entitlementsObject,
        createdAt: iso(row.createdAt)!,
        updatedAt: iso(row.updatedAt)!,
      }))
    : [];

  const settingRows = canSettings
    ? await db
        .select({
          key: platformSettings.key,
          value: platformSettings.value,
          description: platformSettings.description,
          category: platformSettings.category,
        })
        .from(platformSettings)
        .orderBy(asc(platformSettings.category), asc(platformSettings.key))
    : [];

  const flagRows = canSettings
    ? await db
        .select({
          key: featureFlags.key,
          name: featureFlags.name,
          description: featureFlags.description,
          enabled: featureFlags.enabled,
          rolloutPct: featureFlags.rolloutPct,
        })
        .from(featureFlags)
        .orderBy(asc(featureFlags.name))
    : [];

  const announcementRows = canSettings
    ? await db
        .select({
          id: announcements.id,
          title: announcements.title,
          body: announcements.body,
          audience: announcements.audience,
          channel: announcements.channel,
          status: announcements.status,
          scheduledAt: announcements.scheduledAt,
          sentAt: announcements.sentAt,
          createdAt: announcements.createdAt,
        })
        .from(announcements)
        .orderBy(desc(announcements.createdAt))
        .limit(100)
    : [];

  const templateRows = canSettings
    ? await db
        .select({
          key: notificationTemplates.key,
          name: notificationTemplates.name,
          channel: notificationTemplates.channel,
          subject: notificationTemplates.subject,
          body: notificationTemplates.body,
          isActive: notificationTemplates.isActive,
        })
        .from(notificationTemplates)
        .orderBy(asc(notificationTemplates.name))
    : [];

  const incidentRows = canSettings
    ? await db
        .select({
          id: systemIncidents.id,
          title: systemIncidents.title,
          description: systemIncidents.description,
          severity: systemIncidents.severity,
          status: systemIncidents.status,
          affectedArea: systemIncidents.affectedArea,
          assignedName: staff.name,
          createdAt: systemIncidents.createdAt,
        })
        .from(systemIncidents)
        .leftJoin(staff, eq(systemIncidents.assignedStaffId, staff.id))
        .orderBy(desc(systemIncidents.createdAt))
        .limit(100)
    : [];

  const systemErrorRows = canSettings
    ? await db
        .select({
          id: systemErrors.id,
          fingerprint: systemErrors.fingerprint,
          actorType: systemErrors.actorType,
          title: systemErrors.title,
          category: systemErrors.category,
          severity: systemErrors.severity,
          whatHappened: systemErrors.whatHappened,
          whyItHappened: systemErrors.whyItHappened,
          whereItHappened: systemErrors.whereItHappened,
          howToResolve: systemErrors.howToResolve,
          actorContext: systemErrors.actorContext,
          technicalDetails: systemErrors.technicalDetails,
          occurrenceCount: systemErrors.occurrenceCount,
          affectedUsersCount: systemErrors.affectedUsersCount,
          status: systemErrors.status,
          wasRegression: systemErrors.wasRegression,
          firstSeenAt: systemErrors.firstSeenAt,
          lastSeenAt: systemErrors.lastSeenAt,
        })
        .from(systemErrors)
        .orderBy(desc(systemErrors.lastSeenAt))
        .limit(200)
    : [];

  const investigationRows = canUsers || canProperties
    ? await db
        .select({
          id: investigationCases.id,
          caseNumber: investigationCases.caseNumber,
          subjectType: investigationCases.subjectType,
          subjectId: investigationCases.subjectId,
          listingTitle: listings.title,
          category: investigationCases.category,
          priority: investigationCases.priority,
          status: investigationCases.status,
          summary: investigationCases.summary,
          assignedName: staff.name,
          resolution: investigationCases.resolution,
          createdAt: investigationCases.createdAt,
        })
        .from(investigationCases)
        .leftJoin(listings, eq(investigationCases.listingId, listings.id))
        .leftJoin(staff, eq(investigationCases.assignedStaffId, staff.id))
        .where(scope)
        .orderBy(desc(investigationCases.createdAt))
        .limit(100)
    : [];

  const notificationRows = canSupport || canSettings
    ? await db
        .select({
          id: notifications.id,
          type: notifications.type,
          title: notifications.title,
          body: notifications.body,
          phoneNumber: notifications.phoneNumber,
          readAt: notifications.readAt,
          createdAt: notifications.createdAt,
        })
        .from(notifications)
        .orderBy(desc(notifications.createdAt))
        .limit(100)
    : [];

  const demandDistricts: DemandRow[] = canProperties
    ? await db
        .select({
          name: districts.name,
          searches: sql<number>`count(*)::int`,
          zeroResults:
            sql<number>`sum(case when ${searchEvents.resultCount} = 0 then 1 else 0 end)::int`,
          avgResults:
            sql<number>`coalesce(round(avg(${searchEvents.resultCount})), 0)::int`,
        })
        .from(searchEvents)
        .innerJoin(districts, eq(searchEvents.districtCode, districts.code))
        .where(and(gte(searchEvents.createdAt, weekStart), searchScope))
        .groupBy(districts.name)
        .orderBy(desc(sql`count(*)`))
        .limit(8)
    : [];

  const demandSectors: DemandRow[] = canProperties
    ? await db
        .select({
          name: sectors.name,
          searches: sql<number>`count(*)::int`,
          zeroResults:
            sql<number>`sum(case when ${searchEvents.resultCount} = 0 then 1 else 0 end)::int`,
          avgResults:
            sql<number>`coalesce(round(avg(${searchEvents.resultCount})), 0)::int`,
        })
        .from(searchEvents)
        .innerJoin(sectors, eq(searchEvents.sectorCode, sectors.code))
        .where(and(gte(searchEvents.createdAt, weekStart), searchScope))
        .groupBy(sectors.name)
        .orderBy(desc(sql`count(*)`))
        .limit(8)
    : [];

  const staffOptions = staffRows.map((row) => ({
    id: row.id,
    name: row.name,
    role: row.role,
  }));

  return {
    generatedAt: new Date().toISOString(),
    member: {
      name: session.name,
      role: session.role,
      label: roleLabel(session.role),
      adminLevel: session.adminLevel,
      isBootstrap: session.isBootstrap,
      mfaEnabled: session.mfaEnabled,
    },
    permissions: ALL_PERMISSIONS.filter((permission) =>
      sessionCan(session, permission),
    ),
    kpis: {
      users: userCount?.n ?? 0,
      landlords: landlordCount?.n ?? 0,
      activeListings: activeCount?.n ?? 0,
      pendingListings: pendingCount?.n ?? 0,
      openReports: openReportCount?.n ?? 0,
      pendingVerification: verificationCount?.n ?? 0,
      openTickets: ticketCount?.n ?? 0,
      pendingRefunds: refundCount?.n ?? 0,
      failedPayments: failedPaymentCount?.n ?? 0,
      openIncidents: incidentCount?.n ?? 0,
      openInvestigations: investigationCount?.n ?? 0,
      revenueToday: revenueToday?.total ?? 0,
    },
    users: userRows.map((row) => ({
      ...row,
      roles: row.roles ? row.roles.split(",").filter(Boolean) : [],
      createdAt: iso(row.createdAt)!,
    })),
    landlords: landlordRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    listings: listingRows.map((row) => ({
      ...row,
      propertyVerifiedAt: iso(row.propertyVerifiedAt),
      identityVerifiedAt: iso(row.identityVerifiedAt),
      expiresAt: iso(row.expiresAt),
      createdAt: iso(row.createdAt)!,
    })),
    reports: reportRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    moderation: moderationRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    verification: verificationRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    support: supportRows.map((row) => ({
      ...row,
      slaDueAt: iso(row.slaDueAt),
      createdAt: iso(row.createdAt)!,
    })),
    payments: paymentRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    billingTransactions: billingRows.map((row) => ({
      ...row,
      paidAt: iso(row.paidAt),
      createdAt: iso(row.createdAt)!,
    })),
    refunds: refundRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    staff: staffRows.map((row) => ({
      ...row,
      scopes: (scopeByStaff.get(row.id) ?? []).map((scope) => ({
        level: scope.level,
        provinceCode: scope.provinceCode,
        provinceName: scope.provinceName,
        districtCode: scope.districtCode,
        districtName: scope.districtName,
      })),
      lastLoginAt: iso(row.lastLoginAt),
      createdAt: iso(row.createdAt)!,
    })),
    roles: roleRows,
    audit: auditRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    locationCorrections: correctionRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    locations: {
      provinces: provinceRows,
      districts: districtRows,
      sectorCount: sectorCount?.n ?? 0,
      cellCount: cellCount?.n ?? 0,
      villageCount: villageCount?.n ?? 0,
    },
    settings: settingRows,
    pricingProducts: pricingRows,
    flags: flagRows,
    announcements: announcementRows.map((row) => ({
      ...row,
      scheduledAt: iso(row.scheduledAt),
      sentAt: iso(row.sentAt),
      createdAt: iso(row.createdAt)!,
    })),
    templates: templateRows,
    incidents: incidentRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    investigations: investigationRows.map((row) => ({
      ...row,
      createdAt: iso(row.createdAt)!,
    })),
    systemErrors: systemErrorRows.map((row) => ({
      ...row,
      actorContext: (row.actorContext as Record<string, unknown>) ?? {},
      technicalDetails: (row.technicalDetails as Record<string, unknown>) ?? {},
      firstSeenAt: iso(row.firstSeenAt)!,
      lastSeenAt: iso(row.lastSeenAt)!,
    })),
    systemErrorSummary: {
      status: (systemErrorCount?.n ?? 0) > 0 && (adminControlErrorCount?.n ?? 0) + (userFrictionCount?.n ?? 0) > 5 ? "critical" : (systemErrorCount?.n ?? 0) > 0 ? "degraded" : "healthy",
      activeIssues: systemErrorCount?.n ?? 0,
      adminControlErrors: adminControlErrorCount?.n ?? 0,
      userFriction: userFrictionCount?.n ?? 0,
      affectedUsers24h: systemErrorRows
        .filter((row) => row.lastSeenAt >= new Date(Date.now() - 24 * 60 * 60 * 1000))
        .reduce((sum, row) => sum + (row.affectedUsersCount ?? 0), 0),
    },
    notifications: notificationRows.map((row) => ({
      ...row,
      readAt: iso(row.readAt),
      createdAt: iso(row.createdAt)!,
    })),
    demand: { districts: demandDistricts, sectors: demandSectors },
    staffOptions,
    roleCatalog: PERMISSION_CATALOG,
    permissionCatalog: PERMISSION_CATALOG,
    staffRoles: STAFF_ROLES,
    adminLevels: ADMIN_LEVELS,
  };
}

async function AdminGate() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");
  const data = await loadData(session);

  return (
    <main className="min-h-screen bg-[#F7F8F7]">
      <SuperConsole {...data} />
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1600px] px-4 py-8">
          <div className="h-40 animate-pulse rounded-2xl bg-[#EEF2EF]" />
        </main>
      }
    >
      <AdminGate />
    </Suspense>
  );
}







