import { desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  approvalRequests,
  auditLogs,
  cells,
  districts,
  listings,
  locationCorrections,
  provinces,
  sectors,
  staff,
  villages,
} from "@/db/schema";
import { PROPERTY_TYPE_DESCRIPTIONS, PROPERTY_TYPES, propertyTypeLabel } from "@/lib/listings";
import { sessionCan, type StaffSession } from "@/lib/staff-auth";

export { formatDate, formatRelative, statusTone, type MarketingTone as ContentTone } from "@/lib/marketing";

export function canAccessContent(session: StaffSession): boolean {
  return (
    session.role === "content" ||
    session.role === "admin" ||
    session.role === "superadmin" ||
    sessionCan(session, "locations.manage")
  );
}

export function contentPermissions(session: StaffSession) {
  return {
    canManageLocations: sessionCan(session, "locations.manage"),
    canViewProperties: sessionCan(session, "properties.view"),
    canViewAnalytics: sessionCan(session, "analytics.view"),
    canExportAnalytics: sessionCan(session, "analytics.export"),
  };
}

export function contentScopeLabel(session: StaffSession): string {
  return sessionCan(session, "locations.manage") ? "Location and content workspace" : "Content overview";
}

export async function contentSummary() {
  const [provincesCount, districtsCount, sectorsCount, cellsCount, villagesCount, pendingCorrections, pendingApprovals, landmarkRows, popularRows] = await Promise.all([
    db.select({ value: sql<number>`count(*)::int` }).from(provinces),
    db.select({ value: sql<number>`count(*)::int` }).from(districts),
    db.select({ value: sql<number>`count(*)::int` }).from(sectors),
    db.select({ value: sql<number>`count(*)::int` }).from(cells),
    db.select({ value: sql<number>`count(*)::int` }).from(villages),
    db.select({ value: sql<number>`count(*)::int` }).from(locationCorrections).where(eq(locationCorrections.status, "pending")),
    db.select({ value: sql<number>`count(*)::int` }).from(approvalRequests).where(eq(approvalRequests.status, "pending")),
    db.select({ value: sql<number>`count(distinct ${listings.landmark})::int` }).from(listings).where(sql`${listings.landmark} is not null and ${listings.landmark} <> ''`),
    db.select({ value: sql<number>`count(distinct ${listings.popularArea})::int` }).from(listings).where(sql`${listings.popularArea} is not null and ${listings.popularArea} <> ''`),
  ]);
  return {
    provinces: provincesCount[0]?.value ?? 0,
    districts: districtsCount[0]?.value ?? 0,
    sectors: sectorsCount[0]?.value ?? 0,
    cells: cellsCount[0]?.value ?? 0,
    villages: villagesCount[0]?.value ?? 0,
    pendingCorrections: pendingCorrections[0]?.value ?? 0,
    pendingApprovals: pendingApprovals[0]?.value ?? 0,
    landmarks: landmarkRows[0]?.value ?? 0,
    popularAreas: popularRows[0]?.value ?? 0,
  };
}

export async function loadProvinces() {
  return db
    .select({
      code: provinces.code,
      name: provinces.name,
      slug: provinces.slug,
      districts: sql<number>`(select count(*)::int from districts d where d.province_code = ${provinces.code})`,
      listings: sql<number>`(select count(*)::int from listings l where l.province_code = ${provinces.code})`,
    })
    .from(provinces)
    .orderBy(provinces.name);
}

export async function loadDistricts() {
  return db
    .select({
      code: districts.code,
      name: districts.name,
      slug: districts.slug,
      provinceCode: districts.provinceCode,
      provinceName: provinces.name,
      sectors: sql<number>`(select count(*)::int from sectors s where s.district_code = ${districts.code})`,
      listings: sql<number>`(select count(*)::int from listings l where l.district_code = ${districts.code})`,
    })
    .from(districts)
    .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
    .orderBy(provinces.name, districts.name)
    .limit(200);
}

export async function loadSectors() {
  return db
    .select({
      code: sectors.code,
      name: sectors.name,
      slug: sectors.slug,
      districtCode: sectors.districtCode,
      districtName: districts.name,
      provinceName: provinces.name,
      cells: sql<number>`(select count(*)::int from cells c where c.sector_code = ${sectors.code})`,
      listings: sql<number>`(select count(*)::int from listings l where l.sector_code = ${sectors.code})`,
    })
    .from(sectors)
    .innerJoin(districts, eq(sectors.districtCode, districts.code))
    .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
    .orderBy(provinces.name, districts.name, sectors.name)
    .limit(250);
}

export async function loadCells() {
  return db
    .select({
      code: cells.code,
      name: cells.name,
      sectorCode: cells.sectorCode,
      sectorName: sectors.name,
      districtName: districts.name,
      villages: sql<number>`(select count(*)::int from villages v where v.cell_code = ${cells.code})`,
      listings: sql<number>`(select count(*)::int from listings l where l.cell_code = ${cells.code})`,
    })
    .from(cells)
    .innerJoin(sectors, eq(cells.sectorCode, sectors.code))
    .innerJoin(districts, eq(sectors.districtCode, districts.code))
    .orderBy(districts.name, sectors.name, cells.name)
    .limit(250);
}

export async function loadVillages() {
  return db
    .select({
      code: villages.code,
      name: villages.name,
      cellCode: villages.cellCode,
      cellName: cells.name,
      sectorName: sectors.name,
      districtName: districts.name,
      listings: sql<number>`(select count(*)::int from listings l where l.village_code = ${villages.code})`,
    })
    .from(villages)
    .innerJoin(cells, eq(villages.cellCode, cells.code))
    .innerJoin(sectors, eq(cells.sectorCode, sectors.code))
    .innerJoin(districts, eq(sectors.districtCode, districts.code))
    .orderBy(districts.name, sectors.name, cells.name, villages.name)
    .limit(300);
}

export async function loadLandmarks() {
  return db
    .select({
      name: listings.landmark,
      provinceName: listings.provinceName,
      districtName: listings.districtName,
      sectorName: listings.sectorName,
      count: sql<number>`count(*)::int`,
    })
    .from(listings)
    .where(sql`${listings.landmark} is not null and ${listings.landmark} <> ''`)
    .groupBy(listings.landmark, listings.provinceName, listings.districtName, listings.sectorName)
    .orderBy(desc(sql`count(*)`))
    .limit(200);
}

export async function loadPopularAreas() {
  return db
    .select({
      name: listings.popularArea,
      provinceName: listings.provinceName,
      districtName: listings.districtName,
      sectorName: listings.sectorName,
      count: sql<number>`count(*)::int`,
    })
    .from(listings)
    .where(sql`${listings.popularArea} is not null and ${listings.popularArea} <> ''`)
    .groupBy(listings.popularArea, listings.provinceName, listings.districtName, listings.sectorName)
    .orderBy(desc(sql`count(*)`))
    .limit(200);
}

export async function loadPropertyTypeContent() {
  const rows = await db
    .select({ propertyType: listings.propertyType, count: sql<number>`count(*)::int`, available: sql<number>`count(*) filter (where ${listings.status} = 'available')::int` })
    .from(listings)
    .groupBy(listings.propertyType);
  const byType = new Map(rows.map((row) => [row.propertyType, row]));
  return PROPERTY_TYPES.map((type) => ({
    type: type.value,
    label: propertyTypeLabel(type.value),
    description: PROPERTY_TYPE_DESCRIPTIONS[type.value as keyof typeof PROPERTY_TYPE_DESCRIPTIONS] ?? "",
    total: byType.get(type.value)?.count ?? 0,
    available: byType.get(type.value)?.available ?? 0,
  }));
}

export async function loadLocationCorrections() {
  return db
    .select({
      id: locationCorrections.id,
      locationLevel: locationCorrections.locationLevel,
      locationCode: locationCorrections.locationCode,
      currentName: locationCorrections.currentName,
      proposedName: locationCorrections.proposedName,
      note: locationCorrections.note,
      status: locationCorrections.status,
      requestedBy: locationCorrections.requestedBy,
      reviewedAt: locationCorrections.reviewedAt,
      createdAt: locationCorrections.createdAt,
    })
    .from(locationCorrections)
    .orderBy(desc(locationCorrections.createdAt))
    .limit(200);
}

export async function loadContentApprovals() {
  const rows = await db
    .select({
      id: approvalRequests.id,
      requestType: approvalRequests.requestType,
      status: approvalRequests.status,
      targetType: approvalRequests.targetType,
      targetId: approvalRequests.targetId,
      reason: approvalRequests.reason,
      decisionReason: approvalRequests.decisionReason,
      createdAt: approvalRequests.createdAt,
      decidedAt: approvalRequests.decidedAt,
      requestedByName: staff.name,
    })
    .from(approvalRequests)
    .leftJoin(staff, eq(approvalRequests.requestedByStaffId, staff.id))
    .orderBy(desc(approvalRequests.createdAt))
    .limit(150);
  return rows;
}

export async function loadContentHistory() {
  return db
    .select({
      id: auditLogs.id,
      actor: auditLogs.actor,
      actorRole: auditLogs.actorRole,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      result: auditLogs.result,
      reason: auditLogs.reason,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(sql`${auditLogs.action} like 'location_%' or ${auditLogs.action} like 'content_%' or ${auditLogs.entityType} in ('location_correction','province','district','sector','cell','village','announcement','faq','help_article')`)
    .orderBy(desc(auditLogs.createdAt))
    .limit(200);
}
