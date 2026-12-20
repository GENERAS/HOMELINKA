import { inArray, or, sql, type SQL } from "drizzle-orm";

import { listings, searchEvents } from "@/db/schema";
import type { StaffSession } from "@/lib/staff-auth";

export function listingScopeCondition(
  session: StaffSession,
): SQL | undefined {
  if (
    session.isBootstrap ||
    session.adminLevel === "superadmin" ||
    session.adminLevel === "national"
  ) {
    return undefined;
  }

  const provinceCodes = session.scopes
    .filter((scope) => scope.level === "province")
    .map((scope) => scope.provinceCode);
  const districtCodes = session.scopes
    .filter((scope) => scope.level === "district" && scope.districtCode != null)
    .map((scope) => scope.districtCode as number);

  const conditions: SQL[] = [];
  if (provinceCodes.length > 0) {
    conditions.push(inArray(listings.provinceCode, provinceCodes));
  }
  if (districtCodes.length > 0) {
    conditions.push(inArray(listings.districtCode, districtCodes));
  }
  if (conditions.length === 0) return sql`false`;
  return or(...conditions);
}

export function searchEventScopeCondition(
  session: StaffSession,
): SQL | undefined {
  if (hasNationalScope(session)) return undefined;

  const provinceCodes = session.scopes
    .filter((scope) => scope.level === "province")
    .map((scope) => scope.provinceCode);
  const districtCodes = session.scopes
    .filter((scope) => scope.level === "district" && scope.districtCode != null)
    .map((scope) => scope.districtCode as number);

  const conditions: SQL[] = [];
  if (provinceCodes.length > 0) {
    conditions.push(inArray(searchEvents.provinceCode, provinceCodes));
  }
  if (districtCodes.length > 0) {
    conditions.push(inArray(searchEvents.districtCode, districtCodes));
  }
  if (conditions.length === 0) return sql`false`;
  return or(...conditions);
}

export function hasNationalScope(session: StaffSession): boolean {
  return (
    session.isBootstrap ||
    session.adminLevel === "superadmin" ||
    session.adminLevel === "national"
  );
}
