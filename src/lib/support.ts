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
  lte,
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
  supportMessages,
  supportTickets,
  users,
} from "@/db/schema";
import { hasNationalScope } from "@/lib/access-scope";
import {
  canAccessGeography,
  sessionCan,
  type StaffSession,
} from "@/lib/staff-auth";
import {
  normalizeSupportPriority,
  normalizeSupportStatus,
} from "@/lib/support-display";

export {
  normalizeSupportPriority,
  normalizeSupportStatus,
  supportCategoryLabel,
  supportPriorityLabel,
  supportStatusLabel,
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_PRIORITY_LABELS,
  SUPPORT_STATUS_LABELS,
} from "@/lib/support-display";

export const SUPPORT_STATUSES = [
  "open",
  "in_progress",
  "waiting",
  "resolved",
  "closed",
] as const;

export const OPEN_SUPPORT_STATUSES = ["open", "in_progress", "waiting"] as const;

export const SUPPORT_PRIORITIES = ["low", "normal", "high", "urgent"] as const;

export const SUPPORT_CATEGORIES = [
  "general",
  "listing",
  "payment",
  "account",
  "verification",
  "appeal",
  "technical",
] as const;

export type SupportTone = "teal" | "coral" | "amber" | "gray" | "blue";

export function supportStatusTone(status: string): SupportTone {
  const normalized = normalizeSupportStatus(status);
  if (normalized === "resolved" || normalized === "closed") return "teal";
  if (normalized === "waiting") return "blue";
  if (normalized === "in_progress") return "amber";
  if (normalized === "open") return "coral";
  return "gray";
}

export function supportPriorityTone(priority: string): SupportTone {
  const normalized = normalizeSupportPriority(priority);
  if (normalized === "urgent") return "coral";
  if (normalized === "high") return "amber";
  if (normalized === "low") return "gray";
  return "blue";
}

export function supportActionLabel(action: string): string {
  const labels: Record<string, string> = {
    "support.ticket_created": "Ticket created",
    "support.claim": "Claimed ticket",
    "support.release": "Released ticket",
    "support.assign": "Assigned ticket",
    "support.reply": "Replied to requester",
    "support.internal_note": "Added internal note",
    "support.status": "Changed ticket status",
    "support.priority": "Changed ticket priority",
  };
  return labels[action] ?? action.replaceAll(".", " ");
}

export function supportReference(ticketNumber: string): string {
  return ticketNumber;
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

export function slaLabel(value: Date | string | null | undefined): string {
  if (!value) return "No SLA";
  const date = value instanceof Date ? value : new Date(value);
  const diff = date.getTime() - Date.now();
  const hours = Math.round(Math.abs(diff) / 3600000);
  if (diff < 0) return `${hours}h overdue`;
  if (hours < 1) return "Due soon";
  if (hours < 48) return `Due in ${hours}h`;
  const days = Math.round(hours / 24);
  return `Due in ${days}d`;
}

export function isSlaOverdue(
  value: Date | string | null | undefined,
  status: string,
): boolean {
  if (!value) return false;
  if (!(OPEN_SUPPORT_STATUSES as readonly string[]).includes(status)) {
    return false;
  }
  const date = value instanceof Date ? value : new Date(value);
  return date.getTime() < Date.now();
}

export function startOfToday(): Date {
  const value = new Date();
  value.setHours(0, 0, 0, 0);
  return value;
}

export function canAccessSupport(session: StaffSession): boolean {
  return sessionCan(session, "support.view");
}

export function supportPermissions(session: StaffSession) {
  return {
    canView: sessionCan(session, "support.view"),
    canReply: sessionCan(session, "support.reply"),
    canAssign: sessionCan(session, "support.assign"),
    canResolve: sessionCan(session, "support.resolve"),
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

function supportScopeCondition(session: StaffSession): SQL | undefined {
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
      sql`sp.province_code in (${sqlCodeList(provinceCodes)})`,
    );
  }
  if (districtCodes.length > 0) {
    userScopeParts.push(
      sql`sp.district_code in (${sqlCodeList(districtCodes)})`,
    );
  }
  const userScope = sql.join(userScopeParts, sql` or `);
  const accountScope = sql`exists (
    select 1 from listings sp
    where sp.landlord_user_id = ${supportTickets.userId}
      and (${userScope})
  )`;

  return or(
    linkedScope,
    and(isNull(supportTickets.listingId), accountScope),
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

const assignedStaff = alias(staff, "support_assigned_staff");

const ticketSelection = {
  id: supportTickets.id,
  ticketNumber: supportTickets.ticketNumber,
  requesterPhone: supportTickets.requesterPhone,
  userId: supportTickets.userId,
  listingId: supportTickets.listingId,
  category: supportTickets.category,
  subject: supportTickets.subject,
  description: supportTickets.description,
  status: supportTickets.status,
  priority: supportTickets.priority,
  assignedStaffId: supportTickets.assignedStaffId,
  slaDueAt: supportTickets.slaDueAt,
  resolution: supportTickets.resolution,
  createdAt: supportTickets.createdAt,
  updatedAt: supportTickets.updatedAt,
  closedAt: supportTickets.closedAt,
  assignedName: assignedStaff.name,
  assignedRole: assignedStaff.role,
  userName: users.fullName,
  userPhone: users.phoneNumber,
  userEmail: users.email,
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
  organizationName: landlordOrganizations.name,
};

export type SupportTicketRow = {
  id: string;
  ticketNumber: string;
  requesterPhone: string;
  userId: string | null;
  listingId: string | null;
  category: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  assignedStaffId: string | null;
  slaDueAt: Date | null;
  resolution: string | null;
  createdAt: Date;
  updatedAt: Date;
  closedAt: Date | null;
  assignedName: string | null;
  assignedRole: string | null;
  userName: string | null;
  userPhone: string | null;
  userEmail: string | null;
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
  organizationName: string | null;
};

export type SupportSummary = {
  open: number;
  inProgress: number;
  waiting: number;
  overdue: number;
  assignedToMe: number;
  highPriority: number;
  resolvedToday: number;
};

export async function supportSummary(
  session: StaffSession,
): Promise<SupportSummary> {
  const scope = supportScopeCondition(session);
  const today = startOfToday();
  const assignedCondition = session.staffId
    ? eq(supportTickets.assignedStaffId, session.staffId)
    : isNull(supportTickets.assignedStaffId);

  const [
    [open],
    [inProgress],
    [waiting],
    [overdue],
    [assignedToMe],
    [highPriority],
    [resolvedToday],
  ] = await Promise.all([
    db
      .select({ n: count() })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .where(and(eq(supportTickets.status, "open"), scope)),
    db
      .select({ n: count() })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .where(and(eq(supportTickets.status, "in_progress"), scope)),
    db
      .select({ n: count() })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .where(and(eq(supportTickets.status, "waiting"), scope)),
    db
      .select({ n: count() })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .where(
        and(
          inArray(supportTickets.status, [...OPEN_SUPPORT_STATUSES]),
          lte(supportTickets.slaDueAt, new Date()),
          scope,
        ),
      ),
    db
      .select({ n: count() })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .where(
        and(
          assignedCondition,
          inArray(supportTickets.status, [...OPEN_SUPPORT_STATUSES]),
          scope,
        ),
      ),
    db
      .select({ n: count() })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .where(
        and(
          inArray(supportTickets.priority, ["high", "urgent"]),
          inArray(supportTickets.status, [...OPEN_SUPPORT_STATUSES]),
          scope,
        ),
      ),
    db
      .select({ n: count() })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .where(
        and(
          gte(supportTickets.updatedAt, today),
          inArray(supportTickets.status, ["resolved", "closed"]),
          scope,
        ),
      ),
  ]);

  return {
    open: Number(open?.n ?? 0),
    inProgress: Number(inProgress?.n ?? 0),
    waiting: Number(waiting?.n ?? 0),
    overdue: Number(overdue?.n ?? 0),
    assignedToMe: Number(assignedToMe?.n ?? 0),
    highPriority: Number(highPriority?.n ?? 0),
    resolvedToday: Number(resolvedToday?.n ?? 0),
  };
}

export type SupportTicketFilters = {
  status?: string;
  priority?: string;
  search?: string;
  assignedTo?: string | null;
  limit?: number;
};

export async function loadSupportTickets(
  session: StaffSession,
  filters: SupportTicketFilters = {},
): Promise<SupportTicketRow[]> {
  const scope = supportScopeCondition(session);
  const search = filters.search?.trim();
  const term = `%${search}%`;

  const status = filters.status ? normalizeSupportStatus(filters.status) : "open";
  const statusCondition =
    status === "all"
      ? inArray(supportTickets.status, [
          ...OPEN_SUPPORT_STATUSES,
          "resolved",
          "closed",
        ])
      : status === "open_status"
        ? inArray(supportTickets.status, [...OPEN_SUPPORT_STATUSES])
        : eq(supportTickets.status, status);

  const priority = filters.priority
    ? normalizeSupportPriority(filters.priority)
    : "all";
  const priorityCondition =
    priority === "all"
      ? undefined
      : eq(supportTickets.priority, priority);

  const searchCondition: SQL | undefined = search
    ? or(
        ilike(supportTickets.ticketNumber, term),
        ilike(supportTickets.subject, term),
        ilike(supportTickets.description, term),
        ilike(supportTickets.requesterPhone, term),
        ilike(supportTickets.category, term),
        ilike(users.fullName, term),
        ilike(users.phoneNumber, term),
        ilike(listings.title, term),
        ilike(listings.landlordName, term),
      )
    : undefined;

  const rows = await db
    .select(ticketSelection)
    .from(supportTickets)
    .leftJoin(listings, eq(supportTickets.listingId, listings.id))
    .leftJoin(users, eq(supportTickets.userId, users.id))
    .leftJoin(
      landlordOrganizations,
      eq(listings.organizationId, landlordOrganizations.id),
    )
    .leftJoin(
      assignedStaff,
      eq(supportTickets.assignedStaffId, assignedStaff.id),
    )
    .where(and(scope, statusCondition, priorityCondition, searchCondition))
    .orderBy(
      sql`case ${supportTickets.priority}
        when 'urgent' then 0
        when 'high' then 1
        when 'normal' then 2
        else 3
      end`,
      asc(supportTickets.slaDueAt),
    )
    .limit(filters.limit ?? 100);

  if (filters.assignedTo === "me") {
    return rows.filter((row) => row.assignedStaffId === session.staffId);
  }
  if (filters.assignedTo === "unassigned") {
    return rows.filter((row) => !row.assignedStaffId);
  }
  return rows;
}

export async function loadSupportAssignments(
  session: StaffSession,
  limit = 50,
): Promise<SupportTicketRow[]> {
  const scope = supportScopeCondition(session);
  const assignedCondition = session.staffId
    ? eq(supportTickets.assignedStaffId, session.staffId)
    : isNull(supportTickets.assignedStaffId);
  return db
    .select(ticketSelection)
    .from(supportTickets)
    .leftJoin(listings, eq(supportTickets.listingId, listings.id))
    .leftJoin(users, eq(supportTickets.userId, users.id))
    .leftJoin(
      landlordOrganizations,
      eq(listings.organizationId, landlordOrganizations.id),
    )
    .leftJoin(
      assignedStaff,
      eq(supportTickets.assignedStaffId, assignedStaff.id),
    )
    .where(
      and(
        assignedCondition,
        inArray(supportTickets.status, [...OPEN_SUPPORT_STATUSES]),
        scope,
      ),
    )
    .orderBy(asc(supportTickets.slaDueAt))
    .limit(limit);
}

export async function loadSupportTicket(
  session: StaffSession,
  ticketId: string,
): Promise<SupportTicketRow | null> {
  const rows = await db
    .select(ticketSelection)
    .from(supportTickets)
    .leftJoin(listings, eq(supportTickets.listingId, listings.id))
    .leftJoin(users, eq(supportTickets.userId, users.id))
    .leftJoin(
      landlordOrganizations,
      eq(listings.organizationId, landlordOrganizations.id),
    )
    .leftJoin(
      assignedStaff,
      eq(supportTickets.assignedStaffId, assignedStaff.id),
    )
    .where(eq(supportTickets.id, ticketId))
    .limit(1);
  const target = rows[0];
  if (!target) return null;
  return (await supportTicketInScope(session, target)) ? target : null;
}

export async function supportTicketInScope(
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

export type SupportMessageRow = {
  id: string;
  ticketId: string;
  authorType: string;
  authorId: string | null;
  body: string;
  isInternal: boolean;
  createdAt: Date;
};

export async function loadSupportMessages(
  ticketId: string,
): Promise<SupportMessageRow[]> {
  return db
    .select({
      id: supportMessages.id,
      ticketId: supportMessages.ticketId,
      authorType: supportMessages.authorType,
      authorId: supportMessages.authorId,
      body: supportMessages.body,
      isInternal: supportMessages.isInternal,
      createdAt: supportMessages.createdAt,
    })
    .from(supportMessages)
    .where(eq(supportMessages.ticketId, ticketId))
    .orderBy(asc(supportMessages.createdAt));
}

export type SupportHistoryRow = {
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
  "support.ticket_created",
  "support.claim",
  "support.release",
  "support.assign",
  "support.reply",
  "support.internal_note",
  "support.status",
  "support.priority",
];

export async function loadSupportHistory(
  session: StaffSession,
  limit = 120,
): Promise<SupportHistoryRow[]> {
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

export async function loadTicketAudit(ticketId: string, limit = 30) {
  return db
    .select({
      id: auditLogs.id,
      actor: auditLogs.actor,
      actorRole: auditLogs.actorRole,
      action: auditLogs.action,
      reason: auditLogs.reason,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.entityType, "support_ticket"),
        eq(auditLogs.entityId, ticketId),
      ),
    )
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}

export async function loadSupportStaff() {
  return db
    .select({
      id: staff.id,
      name: staff.name,
      role: staff.role,
      department: staff.department,
    })
    .from(staff)
    .where(
      and(
        eq(staff.isActive, true),
        inArray(staff.role, ["support", "operations", "district_admin", "province_admin", "national_admin", "admin", "superadmin"]),
      ),
    )
    .orderBy(asc(staff.name))
    .limit(50);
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
