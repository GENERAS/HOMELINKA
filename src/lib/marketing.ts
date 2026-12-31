import { and, desc, eq, gte, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  announcements,
  areaAlerts,
  billingTransactions,
  featureFlags,
  landlordOrganizations,
  listings,
  notificationTemplates,
  promotionCampaigns,
  renterListingViews,
  savedProperties,
  savedSearches,
  searchEvents,
  seekers,
  termsAcceptances,
  unlocks,
  userRoles,
  users,
} from "@/db/schema";
import { hasNationalScope } from "@/lib/access-scope";
import { formatDate, formatRelative, statusTone, type DistrictTone } from "@/lib/district-admin";
import { sessionCan, type StaffSession } from "@/lib/staff-auth";

export { formatDate, formatRelative, statusTone };
export type MarketingTone = DistrictTone;

export function canAccessMarketing(session: StaffSession): boolean {
  return (
    session.role === "marketing" ||
    hasNationalScope(session) ||
    session.role === "admin" ||
    session.role === "superadmin"
  );
}

export function marketingPermissions(session: StaffSession) {
  return {
    canViewProperties: sessionCan(session, "properties.view"),
    canViewAnalytics: sessionCan(session, "analytics.view"),
    canExportAnalytics: sessionCan(session, "analytics.export"),
  };
}

export function marketingScopeLabel(session: StaffSession): string {
  return hasNationalScope(session) ? "Nationwide growth" : "Growth oversight";
}

export type MarketingSummary = {
  totalListings: number;
  availableListings: number;
  activeCampaigns: number;
  campaignSpendRwf: number;
  searches30d: number;
  averageResults: number;
  seekersCount: number;
  activeAreaAlerts: number;
  savedSearchesCount: number;
  paidUnlocks30d: number;
  announcementsSent: number;
  termsAcceptancesCount: number;
};

const last30Days = () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

export async function marketingSummary(session: StaffSession): Promise<MarketingSummary> {
  const perms = marketingPermissions(session);
  const since = last30Days();
  const [totalListings, availableListings, activeCampaigns, campaignSpend, searches, avgResults, seekersCount, activeAreaAlerts, savedSearchesCount, paidUnlocks, announcementsSent, termsCount] = await Promise.all([
    perms.canViewProperties
      ? db.select({ value: sql<number>`count(*)::int` }).from(listings)
      : Promise.resolve([{ value: 0 }]),
    perms.canViewProperties
      ? db.select({ value: sql<number>`count(*)::int` }).from(listings).where(eq(listings.status, "available"))
      : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(promotionCampaigns).where(inActiveCampaignStatuses()),
    db.select({ value: sql<number>`coalesce(sum(${promotionCampaigns.amountRwf}), 0)::int` }).from(promotionCampaigns),
    perms.canViewAnalytics
      ? db.select({ value: sql<number>`count(*)::int` }).from(searchEvents).where(gte(searchEvents.createdAt, since))
      : Promise.resolve([{ value: 0 }]),
    perms.canViewAnalytics
      ? db.select({ value: sql<number>`coalesce(avg(${searchEvents.resultCount}), 0)::int` }).from(searchEvents).where(gte(searchEvents.createdAt, since))
      : Promise.resolve([{ value: 0 }]),
    db.select({ value: sql<number>`count(*)::int` }).from(seekers),
    db.select({ value: sql<number>`count(*)::int` }).from(areaAlerts).where(eq(areaAlerts.isActive, true)),
    db.select({ value: sql<number>`count(*)::int` }).from(savedSearches),
    db.select({ value: sql<number>`count(*)::int` }).from(unlocks).where(and(eq(unlocks.status, "completed"), gte(unlocks.createdAt, since))),
    db.select({ value: sql<number>`count(*)::int` }).from(announcements).where(eq(announcements.status, "sent")),
    db.select({ value: sql<number>`count(*)::int` }).from(termsAcceptances),
  ]);
  return {
    totalListings: totalListings[0]?.value ?? 0,
    availableListings: availableListings[0]?.value ?? 0,
    activeCampaigns: activeCampaigns[0]?.value ?? 0,
    campaignSpendRwf: campaignSpend[0]?.value ?? 0,
    searches30d: searches[0]?.value ?? 0,
    averageResults: avgResults[0]?.value ?? 0,
    seekersCount: seekersCount[0]?.value ?? 0,
    activeAreaAlerts: activeAreaAlerts[0]?.value ?? 0,
    savedSearchesCount: savedSearchesCount[0]?.value ?? 0,
    paidUnlocks30d: paidUnlocks[0]?.value ?? 0,
    announcementsSent: announcementsSent[0]?.value ?? 0,
    termsAcceptancesCount: termsCount[0]?.value ?? 0,
  };
}

function inActiveCampaignStatuses() {
  return sql`${promotionCampaigns.status} in ('active', 'running', 'live', 'approved')`;
}

export async function loadCampaigns() {
  return db
    .select({
      id: promotionCampaigns.id,
      productKey: promotionCampaigns.productKey,
      status: promotionCampaigns.status,
      placement: promotionCampaigns.placement,
      labelled: promotionCampaigns.labelled,
      amountRwf: promotionCampaigns.amountRwf,
      startsAt: promotionCampaigns.startsAt,
      endsAt: promotionCampaigns.endsAt,
      createdAt: promotionCampaigns.createdAt,
      listingTitle: listings.title,
      listingStatus: listings.status,
      provinceName: listings.provinceName,
      districtName: listings.districtName,
    })
    .from(promotionCampaigns)
    .innerJoin(listings, eq(promotionCampaigns.listingId, listings.id))
    .orderBy(desc(promotionCampaigns.createdAt))
    .limit(120);
}

export async function loadCampaignPerformance() {
  const [byProduct, revenueByProduct] = await Promise.all([
    db
      .select({
        productKey: promotionCampaigns.productKey,
        placement: promotionCampaigns.placement,
        status: promotionCampaigns.status,
        count: sql<number>`count(*)::int`,
        spendRwf: sql<number>`coalesce(sum(${promotionCampaigns.amountRwf}), 0)::int`,
      })
      .from(promotionCampaigns)
      .groupBy(promotionCampaigns.productKey, promotionCampaigns.placement, promotionCampaigns.status)
      .orderBy(desc(sql`count(*)`))
      .limit(60),
    db
      .select({
        productKey: billingTransactions.productKey,
        purpose: billingTransactions.purpose,
        count: sql<number>`count(*)::int`,
        paidRwf: sql<number>`coalesce(sum(${billingTransactions.amountRwf}), 0)::int`,
      })
      .from(billingTransactions)
      .where(eq(billingTransactions.status, "paid"))
      .groupBy(billingTransactions.productKey, billingTransactions.purpose)
      .orderBy(desc(sql`sum(${billingTransactions.amountRwf})`))
      .limit(40),
  ]);
  return { byProduct, revenueByProduct };
}

export async function loadLandlordAcquisition() {
  const [supply, roles, organizations] = await Promise.all([
    db
      .select({
        totalLandlordPhones: sql<number>`count(distinct ${listings.landlordPhone})::int`,
        totalListings: sql<number>`count(*)::int`,
        availableListings: sql<number>`count(*) filter (where ${listings.status} = 'available')::int`,
      })
      .from(listings),
    db
      .select({ role: userRoles.role, count: sql<number>`count(distinct ${userRoles.userId})::int` })
      .from(userRoles)
      .where(inArrayStrings(userRoles.role, ["landlord", "representative"]))
      .groupBy(userRoles.role),
    db
      .select({
        id: landlordOrganizations.id,
        name: landlordOrganizations.name,
        status: landlordOrganizations.status,
        createdAt: landlordOrganizations.createdAt,
      })
      .from(landlordOrganizations)
      .orderBy(desc(landlordOrganizations.createdAt))
      .limit(40),
  ]);
  const activeRoles = roles.reduce((sum, row) => sum + row.count, 0);
  return { supply: supply[0] ?? { totalLandlordPhones: 0, totalListings: 0, availableListings: 0 }, activeRoles, organizations };
}

function inArrayStrings(column: typeof userRoles.role, values: string[]) {
  return sql`${column} in (${sql.join(values.map((value) => sql`${value}`), sql`, `)})`;
}

export async function loadRenterAcquisition() {
  const [demand, savedSearchRows, alertZones, monthlySearches, monthlySeekers] = await Promise.all([
    db
      .select({
        seekers: sql<number>`count(*)::int`,
        withEmail: sql<number>`count(*) filter (where ${seekers.email} is not null)::int`,
        withCredits: sql<number>`count(*) filter (where ${seekers.freeUnlockCredits} > 0)::int`,
      })
      .from(seekers),
    db
      .select({ frequency: savedSearches.frequency, alertsEnabled: savedSearches.alertsEnabled, count: sql<number>`count(*)::int` })
      .from(savedSearches)
      .groupBy(savedSearches.frequency, savedSearches.alertsEnabled)
      .orderBy(desc(sql`count(*)`)),
    db
      .select({ provinceCode: areaAlerts.provinceCode, districtCode: areaAlerts.districtCode, count: sql<number>`count(*)::int` })
      .from(areaAlerts)
      .where(eq(areaAlerts.isActive, true))
      .groupBy(areaAlerts.provinceCode, areaAlerts.districtCode)
      .orderBy(desc(sql`count(*)`))
      .limit(40),
    db
      .select({ month: sql<string>`to_char(${searchEvents.createdAt}, 'YYYY-MM')`, count: sql<number>`count(*)::int` })
      .from(searchEvents)
      .groupBy(sql`to_char(${searchEvents.createdAt}, 'YYYY-MM')`)
      .orderBy(desc(sql`to_char(${searchEvents.createdAt}, 'YYYY-MM')`))
      .limit(12),
    db
      .select({ month: sql<string>`to_char(${seekers.createdAt}, 'YYYY-MM')`, count: sql<number>`count(*)::int` })
      .from(seekers)
      .groupBy(sql`to_char(${seekers.createdAt}, 'YYYY-MM')`)
      .orderBy(desc(sql`to_char(${seekers.createdAt}, 'YYYY-MM')`))
      .limit(12),
  ]);
  return {
    demand: demand[0] ?? { seekers: 0, withEmail: 0, withCredits: 0 },
    savedSearches: savedSearchRows,
    alertZones,
    monthlySearches,
    monthlySeekers,
  };
}

export async function loadReferralSignals() {
  const [credits, referralContent, referralFlags] = await Promise.all([
    db
      .select({
        creditedSeekers: sql<number>`count(*) filter (where ${seekers.freeUnlockCredits} > 0)::int`,
        creditsIssued: sql<number>`coalesce(sum(${seekers.freeUnlockCredits}), 0)::int`,
      })
      .from(seekers),
    db
      .select({ id: announcements.id, title: announcements.title, status: announcements.status, audience: announcements.audience, createdAt: announcements.createdAt })
      .from(announcements)
      .where(sql`lower(${announcements.title}) like '%refer%' or lower(${announcements.body}) like '%refer%'`)
      .orderBy(desc(announcements.createdAt))
      .limit(30),
    db
      .select({ key: featureFlags.key, name: featureFlags.name, enabled: featureFlags.enabled, rolloutPct: featureFlags.rolloutPct })
      .from(featureFlags)
      .where(sql`lower(${featureFlags.key}) like '%refer%' or lower(${featureFlags.name}) like '%refer%'`)
      .limit(20),
  ]);
  return { credits: credits[0] ?? { creditedSeekers: 0, creditsIssued: 0 }, referralContent, referralFlags };
}

export async function loadPromotionalContent() {
  const [content, templates] = await Promise.all([
    db
      .select({
        id: announcements.id,
        title: announcements.title,
        audience: announcements.audience,
        channel: announcements.channel,
        status: announcements.status,
        scheduledAt: announcements.scheduledAt,
        sentAt: announcements.sentAt,
        createdAt: announcements.createdAt,
      })
      .from(announcements)
      .orderBy(desc(announcements.createdAt))
      .limit(80),
    db
      .select({ key: notificationTemplates.key, name: notificationTemplates.name, channel: notificationTemplates.channel, isActive: notificationTemplates.isActive, updatedAt: notificationTemplates.updatedAt })
      .from(notificationTemplates)
      .orderBy(notificationTemplates.name)
      .limit(80),
  ]);
  return { content, templates };
}

export async function loadConversionAnalytics() {
  const [searches, listingViews, saves, unlockRows] = await Promise.all([
    db.select({ total: sql<number>`count(*)::int`, uniqueSeekers: sql<number>`count(distinct ${searchEvents.seekerPhone})::int`, zeroResults: sql<number>`count(*) filter (where ${searchEvents.resultCount} = 0)::int` }).from(searchEvents),
    db.select({ total: sql<number>`coalesce(sum(${renterListingViews.viewCount}), 0)::int`, uniqueListings: sql<number>`count(distinct ${renterListingViews.listingId})::int` }).from(renterListingViews),
    db.select({ total: sql<number>`count(*)::int`, uniqueSeekers: sql<number>`count(distinct ${savedProperties.seekerPhone})::int` }).from(savedProperties),
    db.select({ total: sql<number>`count(*)::int`, paid: sql<number>`count(*) filter (where ${unlocks.status} = 'completed')::int`, revenueRwf: sql<number>`coalesce(sum(${unlocks.amountRwf}) filter (where ${unlocks.status} = 'completed'), 0)::int` }).from(unlocks),
  ]);
  const funnel = [
    { label: "Searches", value: searches[0]?.total ?? 0, detail: `${searches[0]?.uniqueSeekers ?? 0} distinct seekers` },
    { label: "Listing views", value: listingViews[0]?.total ?? 0, detail: `${listingViews[0]?.uniqueListings ?? 0} listings viewed` },
    { label: "Saved properties", value: saves[0]?.total ?? 0, detail: `${saves[0]?.uniqueSeekers ?? 0} savers` },
    { label: "Contact unlocks", value: unlockRows[0]?.total ?? 0, detail: `${unlockRows[0]?.paid ?? 0} paid` },
  ];
  return {
    funnel,
    zeroResultSearches: searches[0]?.zeroResults ?? 0,
    unlockRevenueRwf: unlockRows[0]?.revenueRwf ?? 0,
  };
}

export async function loadLandingPagePerformance() {
  const [byQuery, byType, byProvince, byDistrict] = await Promise.all([
    db.select({ query: searchEvents.query, count: sql<number>`count(*)::int`, avgResults: sql<number>`coalesce(avg(${searchEvents.resultCount}), 0)::int` }).from(searchEvents).where(sql`${searchEvents.query} is not null and ${searchEvents.query} <> ''`).groupBy(searchEvents.query).orderBy(desc(sql`count(*)`)).limit(30),
    db.select({ propertyType: searchEvents.propertyType, count: sql<number>`count(*)::int`, avgResults: sql<number>`coalesce(avg(${searchEvents.resultCount}), 0)::int` }).from(searchEvents).where(sql`${searchEvents.propertyType} is not null`).groupBy(searchEvents.propertyType).orderBy(desc(sql`count(*)`)).limit(30),
    db.select({ provinceCode: searchEvents.provinceCode, count: sql<number>`count(*)::int` }).from(searchEvents).where(sql`${searchEvents.provinceCode} is not null`).groupBy(searchEvents.provinceCode).orderBy(desc(sql`count(*)`)).limit(30),
    db.select({ provinceCode: searchEvents.provinceCode, districtCode: searchEvents.districtCode, count: sql<number>`count(*)::int` }).from(searchEvents).where(sql`${searchEvents.districtCode} is not null`).groupBy(searchEvents.provinceCode, searchEvents.districtCode).orderBy(desc(sql`count(*)`)).limit(40),
  ]);
  return { byQuery, byType, byProvince, byDistrict };
}

export async function loadMarketingExperiments() {
  return db.select({ key: featureFlags.key, name: featureFlags.name, description: featureFlags.description, enabled: featureFlags.enabled, rolloutPct: featureFlags.rolloutPct, updatedAt: featureFlags.updatedAt }).from(featureFlags).orderBy(featureFlags.name).limit(100);
}

export async function loadAudienceSegmentation() {
  const [seekerLanguage, seekerContact, userLanguage, userContact] = await Promise.all([
    db.select({ value: seekers.preferredLanguage, count: sql<number>`count(*)::int` }).from(seekers).groupBy(seekers.preferredLanguage).orderBy(desc(sql`count(*)`)),
    db.select({ value: seekers.contactPreference, count: sql<number>`count(*)::int` }).from(seekers).groupBy(seekers.contactPreference).orderBy(desc(sql`count(*)`)),
    db.select({ value: users.preferredLanguage, count: sql<number>`count(*)::int` }).from(users).groupBy(users.preferredLanguage).orderBy(desc(sql`count(*)`)),
    db.select({ value: users.contactPreference, count: sql<number>`count(*)::int` }).from(users).groupBy(users.contactPreference).orderBy(desc(sql`count(*)`)),
  ]);
  return { seekerLanguage, seekerContact, userLanguage, userContact };
}

export async function loadCampaignReports() {
  const [monthlyCampaigns, monthlyBilling, topPlacement] = await Promise.all([
    db.select({ month: sql<string>`to_char(${promotionCampaigns.createdAt}, 'YYYY-MM')`, count: sql<number>`count(*)::int`, spendRwf: sql<number>`coalesce(sum(${promotionCampaigns.amountRwf}), 0)::int` }).from(promotionCampaigns).groupBy(sql`to_char(${promotionCampaigns.createdAt}, 'YYYY-MM')`).orderBy(desc(sql`to_char(${promotionCampaigns.createdAt}, 'YYYY-MM')`)).limit(12),
    db.select({ month: sql<string>`to_char(${billingTransactions.createdAt}, 'YYYY-MM')`, productKey: billingTransactions.productKey, count: sql<number>`count(*)::int`, paidRwf: sql<number>`coalesce(sum(${billingTransactions.amountRwf}) filter (where ${billingTransactions.status} = 'paid'), 0)::int` }).from(billingTransactions).groupBy(sql`to_char(${billingTransactions.createdAt}, 'YYYY-MM')`, billingTransactions.productKey).orderBy(desc(sql`to_char(${billingTransactions.createdAt}, 'YYYY-MM')`)).limit(40),
    db.select({ placement: promotionCampaigns.placement, count: sql<number>`count(*)::int`, spendRwf: sql<number>`coalesce(sum(${promotionCampaigns.amountRwf}), 0)::int` }).from(promotionCampaigns).groupBy(promotionCampaigns.placement).orderBy(desc(sql`count(*)`)),
  ]);
  return { monthlyCampaigns, monthlyBilling, topPlacement };
}

export async function loadConsentCompliance() {
  const [terms, announcementsByChannel, templates, labelled] = await Promise.all([
    db.select({ documentType: termsAcceptances.documentType, documentVersion: termsAcceptances.documentVersion, count: sql<number>`count(*)::int`, latestAt: sql<string>`max(${termsAcceptances.acceptedAt})::text` }).from(termsAcceptances).groupBy(termsAcceptances.documentType, termsAcceptances.documentVersion).orderBy(desc(sql`count(*)`)).limit(40),
    db.select({ audience: announcements.audience, channel: announcements.channel, status: announcements.status, count: sql<number>`count(*)::int` }).from(announcements).groupBy(announcements.audience, announcements.channel, announcements.status).orderBy(desc(sql`count(*)`)),
    db.select({ channel: notificationTemplates.channel, active: sql<number>`count(*) filter (where ${notificationTemplates.isActive} = true)::int`, total: sql<number>`count(*)::int` }).from(notificationTemplates).groupBy(notificationTemplates.channel),
    db.select({ labelled: promotionCampaigns.labelled, count: sql<number>`count(*)::int` }).from(promotionCampaigns).groupBy(promotionCampaigns.labelled),
  ]);
  return { terms, announcementsByChannel, templates, labelled };
}
