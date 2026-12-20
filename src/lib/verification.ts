import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db";
import {
  auditLogs,
  landlordOrganizations,
  listings,
  staff,
  users,
  verificationCases,
} from "@/db/schema";
import { hasNationalScope } from "@/lib/access-scope";
import {
  canAccessGeography,
  sessionCan,
  type StaffSession,
} from "@/lib/staff-auth";

export const OPEN_VERIFICATION_STATUSES = [
  "submitted",
  "pending",
  "under_review",
  "in_review",
  "info_requested",
  "requires_more_info",
] as const;

export const FINAL_VERIFICATION_STATUSES = [
  "approved",
  "verified",
  "rejected",
  "expired",
] as const;

export const SUBMITTED_STATUSES = ["submitted", "pending"] as const;
export const REVIEW_STATUSES = ["under_review", "in_review"] as const;
export const INFO_STATUSES = ["info_requested", "requires_more_info"] as const;

export const VERIFICATION_STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  pending: "Submitted",
  under_review: "Under review",
  in_review: "Under review",
  info_requested: "More info requested",
  requires_more_info: "More info requested",
  approved: "Approved",
  verified: "Approved",
  rejected: "Rejected",
  expired: "Expired",
};

export const VERIFICATION_SUBJECT_LABELS: Record<string, string> = {
  identity: "Landlord identity",
  landlord: "Landlord account",
  organization: "Organization",
  property: "Property",
  property_authorization: "Property authorization",
  listing: "Property",
};

export type VerificationTone =
  | "teal"
  | "coral"
  | "amber"
  | "gray"
  | "blue";

export function verificationStatusLabel(status: string): string {
  return (
    VERIFICATION_STATUS_LABELS[status] ?? status.replaceAll("_", " ")
  );
}

export function verificationStatusTone(status: string): VerificationTone {
  if (["approved", "verified"].includes(status)) return "teal";
  if (["submitted", "pending", "under_review", "in_review"].includes(status)) {
    return "amber";
  }
  if (["info_requested", "requires_more_info"].includes(status)) return "blue";
  if (["rejected", "expired"].includes(status)) return "coral";
  return "gray";
}

export function verificationSubjectLabel(subjectType: string): string {
  return (
    VERIFICATION_SUBJECT_LABELS[subjectType] ??
    subjectType.replaceAll("_", " ")
  );
}

export function verificationActionLabel(action: string): string {
  const labels: Record<string, string> = {
    "verification.claim": "Started verification review",
    "verification.release": "Released verification case",
    "verification.assign": "Assigned verification case",
    "verification.decide": "Recorded verification decision",
    "verification.info_requested": "Requested more information",
    "verification.approved": "Approved verification",
    "verification.rejected": "Rejected verification",
    "verification_case": "Verification decision",
  };
  return labels[action] ?? action.replaceAll(".", " ");
}

export function verificationReference(id: string): string {
  return `VR-${id.replaceAll("-", "").slice(0, 6).toUpperCase()}`;
}

export function formatRwf(value: number | null | undefined): string {
  return `${Number(value ?? 0).toLocaleString("en-US")} RWF`;
}

export function formatDate(
  value: Date | string | null | undefined,
  withTime = false,
): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  return withTime
    ? date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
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

export function ageInHours(value: Date | string | null | undefined): number {
  if (!value) return 0;
  const date = value instanceof Date ? value : new Date(value);
  return Math.max(0, Math.round((Date.now() - date.getTime()) / 3600000));
}

export function startOfToday(): Date {
  const value = new Date();
  value.setHours(0, 0, 0, 0);
  return value;
}

export function canAccessVerification(session: StaffSession): boolean {
  return sessionCan(session, "verification.view");
}

export function verificationPermissions(session: StaffSession) {
  return {
    canView: sessionCan(session, "verification.view"),
    canReview: sessionCan(session, "verification.review"),
    canApprove: sessionCan(session, "verification.approve"),
    canReject: sessionCan(session, "verification.reject"),
  };
}

export function scopeLabel(session: StaffSession): string {
  if (hasNationalScope(session)) return "National scope";
  const parts = session.scopes.map((scope) =>
    scope.level === "district"
      ? `District ${scope.districtCode}`
      : `Province ${scope.provinceCode}`,
  );
  return parts.length > 0 ? parts.join(", ") : "No assigned area";
}

function sqlCodeList(values: number[]): SQL {
  return sql.join(
    values.map((value) => sql`${value}`),
    sql`, `,
  );
}

function verificationScopeCondition(session: StaffSession): SQL | undefined {
  if (hasNationalScope(session)) return undefined;
  const provinceCodes = session.scopes
    .filter((scope) => scope.level === "province")
    .map((scope) => scope.provinceCode);
  const districtCodes = session.scopes
    .filter((scope) => scope.level === "district" && scope.districtCode != null)
    .map((scope) => scope.districtCode as number);
  if (provinceCodes.length === 0 && districtCodes.length === 0) {
    return sql`false`;
  }

  const linkedScope = or(
    provinceCodes.length > 0
      ? inArray(listings.provinceCode, provinceCodes)
      : undefined,
    districtCodes.length > 0
      ? inArray(listings.districtCode, districtCodes)
      : undefined,
  );

  const userScopeParts: SQL[] = [];
  if (provinceCodes.length > 0) {
    userScopeParts.push(
      sql`vp.province_code in (${sqlCodeList(provinceCodes)})`,
    );
  }
  if (districtCodes.length > 0) {
    userScopeParts.push(
      sql`vp.district_code in (${sqlCodeList(districtCodes)})`,
    );
  }
  const userScope = sql.join(userScopeParts, sql` or `);
  const accountScope = sql`exists (
    select 1 from listings vp
    where vp.landlord_user_id = ${verificationCases.userId}
      and (${userScope})
  )`;

  return or(
    linkedScope,
    and(isNull(verificationCases.listingId), accountScope),
  );
}

function auditScopeCondition(session: StaffSession): SQL | undefined {
  if (hasNationalScope(session)) return undefined;
  const provinceCodes = session.scopes
    .filter((scope) => scope.level === "province")
    .map((scope) => scope.provinceCode);
  const districtCodes = session.scopes
    .filter((scope) => scope.level === "district" && scope.districtCode != null)
    .map((scope) => scope.districtCode as number);
  if (provinceCodes.length === 0 && districtCodes.length === 0) {
    return sql`false`;
  }
  return or(
    provinceCodes.length > 0
      ? inArray(auditLogs.scopeProvince, provinceCodes)
      : undefined,
    districtCodes.length > 0
      ? inArray(auditLogs.scopeDistrict, districtCodes)
      : undefined,
  );
}

const assignedStaff = alias(staff, "verification_assigned_staff");
const decidingStaff = alias(staff, "verification_deciding_staff");

const caseSelection = {
  id: verificationCases.id,
  listingId: verificationCases.listingId,
  userId: verificationCases.userId,
  subjectType: verificationCases.subjectType,
  status: verificationCases.status,
  assignedStaffId: verificationCases.assignedStaffId,
  evidenceSummary: verificationCases.evidenceSummary,
  decisionReason: verificationCases.decisionReason,
  decidedAt: verificationCases.decidedAt,
  createdAt: verificationCases.createdAt,
  updatedAt: verificationCases.updatedAt,
  assignedName: assignedStaff.name,
  decidedByName: decidingStaff.name,
  listingTitle: listings.title,
  listingStatus: listings.status,
  listingRent: listings.rentRwf,
  listingNeighborhood: listings.neighborhood,
  listingSectorName: listings.sectorName,
  listingDistrictName: listings.districtName,
  listingProvinceName: listings.provinceName,
  listingProvinceCode: listings.provinceCode,
  listingDistrictCode: listings.districtCode,
  listingLandlordName: listings.landlordName,
  listingLandlordPhone: listings.landlordPhone,
  listingLandlordUserId: listings.landlordUserId,
  listingOrganizationId: listings.organizationId,
  listingIdentityVerifiedAt: listings.identityVerifiedAt,
  listingLandlordVerifiedAt: listings.landlordVerifiedAt,
  listingPropertyVerifiedAt: listings.propertyVerifiedAt,
  userName: users.fullName,
  userPhone: users.phoneNumber,
  userEmail: users.email,
  userStatus: users.status,
  userPhoneVerifiedAt: users.phoneVerifiedAt,
  organizationName: landlordOrganizations.name,
  organizationStatus: landlordOrganizations.status,
};

export type VerificationCaseRow = {
  id: string;
  listingId: string | null;
  userId: string | null;
  subjectType: string;
  status: string;
  assignedStaffId: string | null;
  evidenceSummary: string | null;
  decisionReason: string | null;
  decidedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  assignedName: string | null;
  decidedByName: string | null;
  listingTitle: string | null;
  listingStatus: string | null;
  listingRent: number | null;
  listingNeighborhood: string | null;
  listingSectorName: string | null;
  listingDistrictName: string | null;
  listingProvinceName: string | null;
  listingProvinceCode: number | null;
  listingDistrictCode: number | null;
  listingLandlordName: string | null;
  listingLandlordPhone: string | null;
  listingLandlordUserId: string | null;
  listingOrganizationId: string | null;
  listingIdentityVerifiedAt: Date | null;
  listingLandlordVerifiedAt: Date | null;
  listingPropertyVerifiedAt: Date | null;
  userName: string | null;
  userPhone: string | null;
  userEmail: string | null;
  userStatus: string | null;
  userPhoneVerifiedAt: Date | null;
  organizationName: string | null;
  organizationStatus: string | null;
};

export type VerificationSummary = {
  submitted: number;
  underReview: number;
  infoRequested: number;
  decidedToday: number;
  assignedToMe: number;
  propertyCases: number;
  identityCases: number;
};

export async function verificationSummary(
  session: StaffSession,
): Promise<VerificationSummary> {
  const scope = verificationScopeCondition(session);
  const today = startOfToday();
  const assignedCondition = session.staffId
    ? eq(verificationCases.assignedStaffId, session.staffId)
    : isNull(verificationCases.assignedStaffId);

  const [
    [submitted],
    [underReview],
    [infoRequested],
    [decidedToday],
    [assignedToMe],
    [propertyCases],
    [identityCases],
  ] = await Promise.all([
    db
      .select({ n: count() })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .where(
        and(inArray(verificationCases.status, [...SUBMITTED_STATUSES]), scope),
      ),
    db
      .select({ n: count() })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .where(
        and(inArray(verificationCases.status, [...REVIEW_STATUSES]), scope),
      ),
    db
      .select({ n: count() })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .where(and(inArray(verificationCases.status, [...INFO_STATUSES]), scope)),
    db
      .select({ n: count() })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .where(
        and(
          gte(verificationCases.decidedAt, today),
          inArray(verificationCases.status, ["approved", "verified", "rejected"]),
          scope,
        ),
      ),
    db
      .select({ n: count() })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .where(
        and(
          assignedCondition,
          inArray(verificationCases.status, [...OPEN_VERIFICATION_STATUSES]),
          scope,
        ),
      ),
    db
      .select({ n: count() })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .where(
        and(
          inArray(verificationCases.subjectType, [
            "property",
            "property_authorization",
            "listing",
          ]),
          inArray(verificationCases.status, [...OPEN_VERIFICATION_STATUSES]),
          scope,
        ),
      ),
    db
      .select({ n: count() })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .where(
        and(
          inArray(verificationCases.subjectType, ["identity", "landlord"]),
          inArray(verificationCases.status, [...OPEN_VERIFICATION_STATUSES]),
          scope,
        ),
      ),
  ]);

  return {
    submitted: Number(submitted?.n ?? 0),
    underReview: Number(underReview?.n ?? 0),
    infoRequested: Number(infoRequested?.n ?? 0),
    decidedToday: Number(decidedToday?.n ?? 0),
    assignedToMe: Number(assignedToMe?.n ?? 0),
    propertyCases: Number(propertyCases?.n ?? 0),
    identityCases: Number(identityCases?.n ?? 0),
  };
}

export type VerificationFilters = {
  status?: string;
  search?: string;
  assignedTo?: string | null;
  limit?: number;
};

export async function loadVerificationQueue(
  session: StaffSession,
  filters: VerificationFilters = {},
): Promise<VerificationCaseRow[]> {
  const scope = verificationScopeCondition(session);
  const search = filters.search?.trim();
  const term = `%${search}%`;

  const statusCondition =
    filters.status && filters.status !== "all"
      ? filters.status === "open"
        ? inArray(verificationCases.status, [...OPEN_VERIFICATION_STATUSES])
        : filters.status === "submitted"
          ? inArray(verificationCases.status, [...SUBMITTED_STATUSES])
          : filters.status === "under_review"
            ? inArray(verificationCases.status, [...REVIEW_STATUSES])
            : filters.status === "info_requested"
              ? inArray(verificationCases.status, [...INFO_STATUSES])
              : eq(
                  verificationCases.status,
                  filters.status as (typeof verificationCases.$inferSelect)["status"],
                )
      : inArray(verificationCases.status, [...OPEN_VERIFICATION_STATUSES]);

  const searchCondition: SQL | undefined = search
    ? or(
        ilike(verificationCases.evidenceSummary, term),
        ilike(verificationCases.decisionReason, term),
        ilike(verificationCases.subjectType, term),
        ilike(listings.title, term),
        ilike(listings.landlordName, term),
        ilike(listings.landlordPhone, term),
        ilike(users.fullName, term),
        ilike(users.phoneNumber, term),
        ilike(landlordOrganizations.name, term),
        sql`${verificationCases.id}::text ilike ${term}`,
      )
    : undefined;

  const rows = await db
    .select(caseSelection)
    .from(verificationCases)
    .leftJoin(listings, eq(verificationCases.listingId, listings.id))
    .leftJoin(users, eq(verificationCases.userId, users.id))
    .leftJoin(
      landlordOrganizations,
      eq(listings.organizationId, landlordOrganizations.id),
    )
    .leftJoin(
      assignedStaff,
      eq(verificationCases.assignedStaffId, assignedStaff.id),
    )
    .leftJoin(decidingStaff, eq(verificationCases.decidedByStaffId, decidingStaff.id))
    .where(and(scope, statusCondition, searchCondition))
    .orderBy(asc(verificationCases.createdAt))
    .limit(filters.limit ?? 80);

  if (filters.assignedTo === "me") {
    return rows.filter(
      (row) => row.assignedStaffId === session.staffId,
    );
  }
  if (filters.assignedTo === "unassigned") {
    return rows.filter((row) => !row.assignedStaffId);
  }
  return rows;
}

export async function loadAssignments(
  session: StaffSession,
  limit = 50,
): Promise<VerificationCaseRow[]> {
  const scope = verificationScopeCondition(session);
  const assignedCondition = session.staffId
    ? eq(verificationCases.assignedStaffId, session.staffId)
    : isNull(verificationCases.assignedStaffId);
  return db
    .select(caseSelection)
    .from(verificationCases)
    .leftJoin(listings, eq(verificationCases.listingId, listings.id))
    .leftJoin(users, eq(verificationCases.userId, users.id))
    .leftJoin(
      landlordOrganizations,
      eq(listings.organizationId, landlordOrganizations.id),
    )
    .leftJoin(
      assignedStaff,
      eq(verificationCases.assignedStaffId, assignedStaff.id),
    )
    .leftJoin(decidingStaff, eq(verificationCases.decidedByStaffId, decidingStaff.id))
    .where(
      and(
        assignedCondition,
        inArray(verificationCases.status, [...OPEN_VERIFICATION_STATUSES]),
        scope,
      ),
    )
    .orderBy(asc(verificationCases.createdAt))
    .limit(limit);
}

export async function loadVerificationCase(
  session: StaffSession,
  caseId: string,
): Promise<VerificationCaseRow | null> {
  const row = await db
    .select(caseSelection)
    .from(verificationCases)
    .leftJoin(listings, eq(verificationCases.listingId, listings.id))
    .leftJoin(users, eq(verificationCases.userId, users.id))
    .leftJoin(
      landlordOrganizations,
      eq(listings.organizationId, landlordOrganizations.id),
    )
    .leftJoin(
      assignedStaff,
      eq(verificationCases.assignedStaffId, assignedStaff.id),
    )
    .leftJoin(decidingStaff, eq(verificationCases.decidedByStaffId, decidingStaff.id))
    .where(eq(verificationCases.id, caseId))
    .limit(1);
  const target = row[0];
  if (!target) return null;
  return (await verificationCaseInScope(session, target)) ? target : null;
}

export async function verificationCaseInScope(
  session: StaffSession,
  target: {
    listingId: string | null;
    userId: string | null;
    listingProvinceCode: number | null;
    listingDistrictCode: number | null;
  },
): Promise<boolean> {
  if (session.isBootstrap || !session.staffId || hasNationalScope(session)) {
    return true;
  }
  if (target.listingProvinceCode != null) {
    return canAccessGeography(session, {
      provinceCode: target.listingProvinceCode,
      districtCode: target.listingDistrictCode,
    });
  }
  if (!target.userId) return false;
  const owned = await db
    .select({
      provinceCode: listings.provinceCode,
      districtCode: listings.districtCode,
    })
    .from(listings)
    .where(eq(listings.landlordUserId, target.userId))
    .limit(50);
  return owned.some((listing) =>
    canAccessGeography(session, {
      provinceCode: listing.provinceCode,
      districtCode: listing.districtCode,
    }),
  );
}

export type VerificationHistoryRow = {
  id: string;
  actor: string;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  reason: string | null;
  metadata: string | null;
  createdAt: Date;
};

const HISTORY_ACTIONS = [
  "verification.claim",
  "verification.release",
  "verification.assign",
  "verification.decide",
  "verification.info_requested",
  "verification.approved",
  "verification.rejected",
  "verification_case",
];

export async function loadVerificationHistory(
  session: StaffSession,
  limit = 120,
): Promise<VerificationHistoryRow[]> {
  return db
    .select({
      id: auditLogs.id,
      actor: auditLogs.actor,
      actorRole: auditLogs.actorRole,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      reason: auditLogs.reason,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(
      and(
        inArray(auditLogs.action, HISTORY_ACTIONS),
        auditScopeCondition(session),
      ),
    )
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}

export async function loadCaseAudit(caseId: string, limit = 20) {
  return db
    .select({
      id: auditLogs.id,
      actor: auditLogs.actor,
      action: auditLogs.action,
      reason: auditLogs.reason,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.entityType, "verification_case"),
        eq(auditLogs.entityId, caseId),
      ),
    )
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}

export function metadataValue(
  metadata: string | null,
  key: string,
): string | null {
  if (!metadata) return null;
  try {
    const parsed = JSON.parse(metadata) as Record<string, unknown>;
    const value = parsed[key];
    return typeof value === "string" && value.length > 0 ? value : null;
  } catch {
    return null;
  }
}
