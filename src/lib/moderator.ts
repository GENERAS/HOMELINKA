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

import { db } from "@/db";
import {
  auditLogs,
  listingMedia,
  listings,
  moderationCases,
  reports,
  staff,
} from "@/db/schema";
import { listingScopeCondition, hasNationalScope } from "@/lib/access-scope";
import { MODERATION_REASONS } from "@/lib/moderator-constants";
import {
  sessionCan,
  type StaffSession,
} from "@/lib/staff-auth";

export { MODERATION_REASONS };
export type { ModerationReason } from "@/lib/moderator-constants";

export const OPEN_QUEUE_STATUSES = [
  "pending",
  "under_review",
  "requires_correction",
] as const;

export const MODERATION_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending: "Pending review",
  under_review: "Under review",
  available: "Published",
  approved: "Approved",
  requires_correction: "Needs correction",
  rejected: "Rejected",
  suspended: "Suspended",
  temporarily_unavailable: "Unavailable",
  confirmation_required: "Needs confirmation",
  rented: "Rented",
  expired: "Expired",
  archived: "Archived",
};

export const REPORT_REASON_LABELS: Record<string, string> = {
  already_taken: "Room already taken",
  broker_commission: "Broker commission requested",
  inaccurate_info: "Inaccurate listing information",
};

export const REPORT_CATEGORY_LABELS: Record<string, string> = {
  already_taken: "Room already taken",
  broker_commission: "Broker or extra fee",
  inaccurate_info: "Inaccurate information",
  safety: "Safety concern",
  duplicate: "Duplicate listing",
  other: "Other",
};

export type BadgeTone = "teal" | "coral" | "amber" | "gray" | "blue";

export function moderationStatusLabel(status: string): string {
  return (
    MODERATION_STATUS_LABELS[status] ?? status.replaceAll("_", " ")
  );
}

export function moderationStatusTone(status: string): BadgeTone {
  if (["available", "approved"].includes(status)) return "teal";
  if (["pending", "under_review", "confirmation_required"].includes(status)) {
    return "amber";
  }
  if (["requires_correction", "rejected", "suspended"].includes(status)) {
    return "coral";
  }
  if (["rented", "expired", "temporarily_unavailable", "draft", "archived"].includes(status)) {
    return "gray";
  }
  return "gray";
}

export function moderationReasonLabel(reason: string | null | undefined): string {
  if (!reason) return "No reason recorded";
  return (
    MODERATION_REASONS.find((item) => item.value === reason)?.label ??
    reason.replaceAll("_", " ")
  );
}

export function reportReasonLabel(reason: string): string {
  return REPORT_REASON_LABELS[reason] ?? reason.replaceAll("_", " ");
}

export function reportCategoryLabel(category: string): string {
  return REPORT_CATEGORY_LABELS[category] ?? category.replaceAll("_", " ");
}

export function listingReference(id: string): string {
  return `HL-${id.replaceAll("-", "").slice(0, 6).toUpperCase()}`;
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

export function canAccessModerator(session: StaffSession): boolean {
  return sessionCan(session, "properties.view");
}

export function moderatorPermissions(session: StaffSession) {
  return {
    canView: sessionCan(session, "properties.view"),
    canApprove: sessionCan(session, "properties.approve"),
    canReject: sessionCan(session, "properties.reject"),
    canSuspend: sessionCan(session, "properties.suspend"),
    canRestore: sessionCan(session, "properties.restore"),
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

export function startOfToday(): Date {
  const value = new Date();
  value.setHours(0, 0, 0, 0);
  return value;
}

export type ModeratorSummary = {
  pending: number;
  underReview: number;
  needsCorrection: number;
  approved: number;
  flagged: number;
  openReports: number;
  decidedToday: number;
  assignedToMe: number;
};

export async function moderatorSummary(
  session: StaffSession,
): Promise<ModeratorSummary> {
  const scope = listingScopeCondition(session);
  const auditScope = auditScopeCondition(session);
  const today = startOfToday();

  const [
    [pending],
    [underReview],
    [needsCorrection],
    [approved],
    [flagged],
    [openReports],
    [decidedToday],
    [assignedToMe],
  ] = await Promise.all([
    db
      .select({ n: count() })
      .from(listings)
      .where(and(eq(listings.status, "pending"), scope)),
    db
      .select({ n: count() })
      .from(listings)
      .where(and(eq(listings.status, "under_review"), scope)),
    db
      .select({ n: count() })
      .from(listings)
      .where(and(eq(listings.status, "requires_correction"), scope)),
    db
      .select({ n: count() })
      .from(listings)
      .where(and(inArray(listings.status, ["available", "approved"]), scope)),
    db
      .select({ n: count() })
      .from(listings)
      .where(and(eq(listings.flagged, true), scope)),
    db
      .select({ n: count() })
      .from(reports)
      .innerJoin(listings, eq(reports.listingId, listings.id))
      .where(and(eq(reports.adminStatus, "open"), scope)),
    db
      .select({ n: count() })
      .from(auditLogs)
      .where(
        and(
          gte(auditLogs.createdAt, today),
          inArray(auditLogs.action, [
            "listing.approve",
            "listing.reject",
            "listing.requires_correction",
            "listing.listing_correction",
            "listing.suspend",
            "listing.listing_suspend",
            "listing.restore",
            "listing.listing_restore",
            "moderation.decide",
            "report.dismiss",
            "report.correction",
            "report.suspend",
          ]),
          auditScope,
        ),
      ),
    session.staffId
      ? db
          .select({ n: count() })
          .from(moderationCases)
          .innerJoin(listings, eq(moderationCases.listingId, listings.id))
          .where(
            and(
              eq(moderationCases.assignedStaffId, session.staffId),
              inArray(moderationCases.status, ["pending", "under_review"]),
              scope,
            ),
          )
      : db
          .select({ n: count() })
          .from(moderationCases)
          .innerJoin(listings, eq(moderationCases.listingId, listings.id))
          .where(
            and(
              isNull(moderationCases.assignedStaffId),
              eq(moderationCases.status, "under_review"),
              scope,
            ),
          ),
  ]);

  return {
    pending: Number(pending?.n ?? 0),
    underReview: Number(underReview?.n ?? 0),
    needsCorrection: Number(needsCorrection?.n ?? 0),
    approved: Number(approved?.n ?? 0),
    flagged: Number(flagged?.n ?? 0),
    openReports: Number(openReports?.n ?? 0),
    decidedToday: Number(decidedToday?.n ?? 0),
    assignedToMe: Number(assignedToMe?.n ?? 0),
  };
}

export type LatestCase = {
  id: string;
  listingId: string;
  status: string;
  reason: string | null;
  notes: string | null;
  assignedStaffId: string | null;
  assignedName: string | null;
  decidedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export async function latestCasesFor(
  listingIds: string[],
): Promise<Map<string, LatestCase>> {
  if (listingIds.length === 0) return new Map();
  const rows = await db
    .select({
      id: moderationCases.id,
      listingId: moderationCases.listingId,
      status: moderationCases.status,
      reason: moderationCases.reason,
      notes: moderationCases.notes,
      assignedStaffId: moderationCases.assignedStaffId,
      assignedName: staff.name,
      decidedAt: moderationCases.decidedAt,
      createdAt: moderationCases.createdAt,
      updatedAt: moderationCases.updatedAt,
    })
    .from(moderationCases)
    .leftJoin(staff, eq(moderationCases.assignedStaffId, staff.id))
    .where(inArray(moderationCases.listingId, listingIds))
    .orderBy(desc(moderationCases.createdAt));

  const map = new Map<string, LatestCase>();
  for (const row of rows) {
    if (!map.has(row.listingId)) map.set(row.listingId, row);
  }
  return map;
}

export type ModerationQueueItem = typeof listings.$inferSelect & {
  mediaCount: number;
  openReports: number;
  moderationCase: LatestCase | null;
};

export type ListingStatus = (typeof listings.$inferSelect)["status"];

export type QueueFilters = {
  status?: string;
  statuses?: readonly ListingStatus[];
  search?: string;
  flagged?: boolean;
  assignedTo?: string | null;
  limit?: number;
};

export async function loadModerationQueue(
  session: StaffSession,
  filters: QueueFilters = {},
): Promise<ModerationQueueItem[]> {
  const scope = listingScopeCondition(session);
  const search = filters.search?.trim();
  const term = `%${search}%`;

  const statusCondition =
    filters.statuses && filters.statuses.length > 0
      ? inArray(listings.status, filters.statuses)
      : filters.status && filters.status !== "all"
        ? filters.status === "open"
          ? inArray(listings.status, [...OPEN_QUEUE_STATUSES])
          : eq(
              listings.status,
              filters.status as (typeof listings.$inferSelect)["status"],
            )
        : filters.status === "all" || filters.flagged
          ? undefined
          : inArray(listings.status, [...OPEN_QUEUE_STATUSES]);

  const searchCondition: SQL | undefined = search
    ? or(
        ilike(listings.title, term),
        ilike(listings.neighborhood, term),
        ilike(listings.landlordName, term),
        ilike(listings.landlordPhone, term),
        sql`${listings.id}::text ilike ${term}`,
      )
    : undefined;

  const rows = await db
    .select({
      listing: listings,
      mediaCount: sql<number>`(select count(*) from ${listingMedia} where ${listingMedia.listingId} = ${listings.id})::int`,
      openReports: sql<number>`(select count(*) from ${reports} where ${reports.listingId} = ${listings.id} and ${reports.adminStatus} = 'open')::int`,
    })
    .from(listings)
    .where(
      and(
        scope,
        statusCondition,
        filters.flagged ? eq(listings.flagged, true) : undefined,
        searchCondition,
      ),
    )
    .orderBy(asc(listings.createdAt))
    .limit(filters.limit ?? 60);

  const latest = await latestCasesFor(rows.map((row) => row.listing.id));
  const filtered =
    filters.assignedTo === "me"
      ? rows.filter(
          (row) =>
            latest.get(row.listing.id)?.assignedStaffId === session.staffId,
        )
      : filters.assignedTo === "unassigned"
        ? rows.filter((row) => !latest.get(row.listing.id)?.assignedStaffId)
        : rows;

  return filtered.map((row) => ({
    ...row.listing,
    mediaCount: Number(row.mediaCount ?? 0),
    openReports: Number(row.openReports ?? 0),
    moderationCase: latest.get(row.listing.id) ?? null,
  }));
}

export async function loadFirstListingImages(
  listingIds: string[],
): Promise<Map<string, string>> {
  if (listingIds.length === 0) return new Map();
  const rows = await db
    .select({
      listingId: listingMedia.listingId,
      secureUrl: listingMedia.secureUrl,
    })
    .from(listingMedia)
    .where(inArray(listingMedia.listingId, listingIds))
    .orderBy(asc(listingMedia.sortOrder));
  const firstImage = new Map<string, string>();
  for (const row of rows) {
    if (!firstImage.has(row.listingId)) {
      firstImage.set(row.listingId, row.secureUrl);
    }
  }
  return firstImage;
}

function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function titleKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (word) =>
        word.length > 2 &&
        !["the", "and", "for", "with", "near", "room", "house"].includes(word),
    )
    .slice(0, 5)
    .sort()
    .join(" ");
}

function listingAreaKey(listing: ModerationQueueItem): string {
  return [
    listing.districtCode ?? listing.districtName,
    listing.sectorCode ?? listing.sectorName,
    listing.cellCode ?? listing.cellName,
  ]
    .filter((value) => value != null && String(value).trim().length > 0)
    .join(":");
}

export type DuplicatePair = {
  id: string;
  score: number;
  reasons: string[];
  left: ModerationQueueItem;
  right: ModerationQueueItem;
  rentDifference: number;
};

export async function loadDuplicateCandidates(
  session: StaffSession,
  limit = 30,
): Promise<DuplicatePair[]> {
  const rows = await loadModerationQueue(session, {
    statuses: [
      "pending",
      "under_review",
      "available",
      "approved",
      "requires_correction",
      "confirmation_required",
      "temporarily_unavailable",
    ],
    limit: 250,
  });

  const phoneGroups = new Map<string, ModerationQueueItem[]>();
  const titleGroups = new Map<string, ModerationQueueItem[]>();

  for (const listing of rows) {
    const area = listingAreaKey(listing);
    if (!area) continue;
    const phone = phoneDigits(listing.landlordPhone);
    if (phone.length >= 7) {
      const key = `${phone}|${area}`;
      phoneGroups.set(key, [...(phoneGroups.get(key) ?? []), listing]);
    }
    const title = titleKey(listing.title);
    if (title.length >= 6) {
      const key = `${title}|${area}`;
      titleGroups.set(key, [...(titleGroups.get(key) ?? []), listing]);
    }
  }

  const pairs = new Map<
    string,
    {
      left: ModerationQueueItem;
      right: ModerationQueueItem;
      score: number;
      reasons: Set<string>;
    }
  >();

  function addPair(
    first: ModerationQueueItem,
    second: ModerationQueueItem,
    reason: string,
    score: number,
  ) {
    if (first.id === second.id) return;
    const [left, right] = first.id < second.id ? [first, second] : [second, first];
    const key = `${left.id}|${right.id}`;
    const existing = pairs.get(key);
    if (existing) {
      existing.reasons.add(reason);
      existing.score = Math.max(existing.score, score);
      return;
    }
    pairs.set(key, {
      left,
      right,
      score,
      reasons: new Set([reason]),
    });
  }

  for (const group of phoneGroups.values()) {
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        addPair(
          group[i],
          group[j],
          "Same landlord phone and location",
          70,
        );
      }
    }
  }

  for (const group of titleGroups.values()) {
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        const first = group[i];
        const second = group[j];
        const largestRent = Math.max(Number(first.rentRwf), Number(second.rentRwf), 1);
        const rentDifference =
          Math.abs(Number(first.rentRwf) - Number(second.rentRwf)) / largestRent;
        if (rentDifference > 0.35) continue;
        addPair(
          first,
          second,
          "Similar title, location and rent",
          50,
        );
      }
    }
  }

  return [...pairs.entries()]
    .map(([id, pair]) => {
      const reportBoost =
        Math.min(20, pair.left.openReports * 5 + pair.right.openReports * 5);
      return {
        id,
        score: Math.min(99, pair.score + reportBoost),
        reasons: [...pair.reasons],
        left: pair.left,
        right: pair.right,
        rentDifference: Math.abs(
          Number(pair.left.rentRwf) - Number(pair.right.rentRwf),
        ),
      };
    })
    .sort((first, second) => {
      if (second.score !== first.score) return second.score - first.score;
      return first.left.createdAt.getTime() - second.left.createdAt.getTime();
    })
    .slice(0, limit);
}

export type SuspiciousListing = ModerationQueueItem & {
  suspicionReasons: string[];
};

export async function loadSuspiciousListings(
  session: StaffSession,
  limit = 60,
): Promise<SuspiciousListing[]> {
  const rows = await loadModerationQueue(session, {
    statuses: [
      "pending",
      "under_review",
      "available",
      "approved",
      "requires_correction",
      "confirmation_required",
      "temporarily_unavailable",
      "suspended",
    ],
    limit: 250,
  });

  return rows
    .map((listing) => {
      const suspicionReasons: string[] = [];
      if (listing.flagged) {
        suspicionReasons.push(
          `Flagged: ${listing.flagReason?.replaceAll("_", " ") ?? "system alert"}`,
        );
      }
      if (listing.openReports > 0) {
        suspicionReasons.push(
          `${listing.openReports} open renter report${listing.openReports === 1 ? "" : "s"}`,
        );
      }
      if (listing.mediaCount === 0) suspicionReasons.push("No property photos");
      if (Number(listing.rentRwf) <= 0) suspicionReasons.push("Rent not set");
      if (!listing.publicDescription?.trim()) {
        suspicionReasons.push("No public description");
      }
      if (!listing.identityVerifiedAt) {
        suspicionReasons.push("Landlord identity not verified");
      }
      return { listing, suspicionReasons };
    })
    .filter(({ listing, suspicionReasons }) => {
      const hasRisk =
        listing.flagged ||
        listing.openReports > 0 ||
        listing.mediaCount === 0 ||
        Number(listing.rentRwf) <= 0 ||
        !listing.publicDescription?.trim();
      return hasRisk && suspicionReasons.length > 0;
    })
    .sort((first, second) => {
      if (second.listing.flagged !== first.listing.flagged) {
        return Number(second.listing.flagged) - Number(first.listing.flagged);
      }
      if (second.listing.openReports !== first.listing.openReports) {
        return second.listing.openReports - first.listing.openReports;
      }
      return first.listing.createdAt.getTime() - second.listing.createdAt.getTime();
    })
    .slice(0, limit)
    .map(({ listing, suspicionReasons }) => ({
      ...listing,
      suspicionReasons,
    }));
}

export type AssignmentRow = LatestCase & {
  listingTitle: string;
  listingStatus: string;
  neighborhood: string;
  districtName: string | null;
  landlordName: string;
  createdAtListing: Date;
};

export async function loadAssignments(
  session: StaffSession,
  limit = 40,
): Promise<AssignmentRow[]> {
  const scope = listingScopeCondition(session);
  const rows = await db
    .select({
      id: moderationCases.id,
      listingId: moderationCases.listingId,
      status: moderationCases.status,
      reason: moderationCases.reason,
      notes: moderationCases.notes,
      assignedStaffId: moderationCases.assignedStaffId,
      assignedName: staff.name,
      decidedAt: moderationCases.decidedAt,
      createdAt: moderationCases.createdAt,
      updatedAt: moderationCases.updatedAt,
      listingTitle: listings.title,
      listingStatus: listings.status,
      neighborhood: listings.neighborhood,
      districtName: listings.districtName,
      landlordName: listings.landlordName,
      createdAtListing: listings.createdAt,
    })
    .from(moderationCases)
    .innerJoin(listings, eq(moderationCases.listingId, listings.id))
    .leftJoin(staff, eq(moderationCases.assignedStaffId, staff.id))
    .where(
      and(
        session.staffId
          ? eq(moderationCases.assignedStaffId, session.staffId)
          : isNull(moderationCases.assignedStaffId),
        session.staffId
          ? inArray(moderationCases.status, ["pending", "under_review"])
          : eq(moderationCases.status, "under_review"),
        scope,
      ),
    )
    .orderBy(asc(moderationCases.createdAt))
    .limit(limit);
  return rows;
}

export type ReportQueueItem = {
  id: string;
  listingId: string;
  listingTitle: string;
  listingStatus: string;
  neighborhood: string;
  districtName: string | null;
  seekerPhone: string;
  reason: string;
  adminStatus: string;
  category: string;
  details: string | null;
  evidence: string | null;
  resolutionNote: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export async function loadReportQueue(
  session: StaffSession,
  status = "open",
): Promise<ReportQueueItem[]> {
  const scope = listingScopeCondition(session);
  const statusCondition =
    status === "all" ? undefined : eq(reports.adminStatus, status as "open");
  const rows = await db
    .select({
      id: reports.id,
      listingId: reports.listingId,
      listingTitle: listings.title,
      listingStatus: listings.status,
      neighborhood: listings.neighborhood,
      districtName: listings.districtName,
      seekerPhone: reports.seekerPhone,
      reason: reports.reason,
      adminStatus: reports.adminStatus,
      category: reports.category,
      details: reports.details,
      evidence: reports.evidence,
      resolutionNote: reports.resolutionNote,
      createdAt: reports.createdAt,
      updatedAt: reports.updatedAt,
    })
    .from(reports)
    .innerJoin(listings, eq(reports.listingId, listings.id))
    .where(and(scope, statusCondition))
    .orderBy(desc(reports.createdAt))
    .limit(80);
  return rows;
}

export type HistoryRow = {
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
  "listing.approve",
  "listing.reject",
  "listing.requires_correction",
  "listing.listing_correction",
  "listing.suspend",
  "listing.listing_suspend",
  "listing.restore",
  "listing.listing_restore",
  "listing.rented",
  "moderation.claim",
  "moderation.release",
  "moderation.assign",
  "moderation.decide",
  "moderation.note",
  "moderation.escalate",
  "moderation.clear_flag",
  "moderation.duplicate_separate",
  "listing.reopen",
  "listing.duplicate",
  "report.dismiss",
  "report.correction",
  "report.suspend",
  "report.confirm_refund",
];

export async function loadModerationHistory(
  session: StaffSession,
  limit = 80,
): Promise<HistoryRow[]> {
  const auditScope = auditScopeCondition(session);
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
        auditScope,
      ),
    )
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}

const ACTION_LABELS: Record<string, string> = {
  "listing.approve": "Approved listing",
  "listing.reject": "Rejected listing",
  "listing.requires_correction": "Requested listing correction",
  "listing.listing_correction": "Requested listing correction",
  "listing.suspend": "Suspended listing",
  "listing.listing_suspend": "Suspended listing",
  "listing.restore": "Restored listing",
  "listing.listing_restore": "Restored listing",
  "listing.rented": "Marked listing rented",
  "moderation.claim": "Started review",
  "moderation.release": "Released review",
  "moderation.assign": "Assigned review",
  "moderation.decide": "Decided moderation case",
  "moderation.note": "Added internal moderation note",
  "moderation.escalate": "Escalated listing for review",
  "moderation.clear_flag": "Cleared listing flag",
  "moderation.duplicate_separate": "Kept similar listings separate",
  "listing.reopen": "Reopened listing for review",
  "listing.duplicate": "Marked listing as duplicate",
  "report.dismiss": "Dismissed report",
  "report.correction": "Sent reported listing for correction",
  "report.suspend": "Suspended reported listing",
  "report.confirm_refund": "Confirmed report and refunded credit",
};

export function moderationActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replaceAll(".", " ");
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
