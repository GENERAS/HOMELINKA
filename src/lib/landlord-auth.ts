import { and, asc, eq, inArray, or } from "drizzle-orm";

import { db } from "@/db";
import {
  landlordMemberships,
  landlordOrganizations,
  listings,
  representativeAssignments,
  userRoles,
  users,
} from "@/db/schema";

export type RepresentativePermission =
  | "properties.view"
  | "properties.create"
  | "properties.edit"
  | "photos.manage"
  | "properties.price"
  | "properties.availability"
  | "properties.pause"
  | "properties.renew"
  | "properties.rented"
  | "analytics.view"
  | "inquiries.respond"
  | "notifications.view"
  | "drafts.manage";

export const REPRESENTATIVE_PERMISSION_CATALOG: {
  value: RepresentativePermission;
  label: string;
}[] = [
  { value: "properties.view", label: "View assigned properties" },
  { value: "properties.create", label: "Create listings" },
  { value: "properties.edit", label: "Edit assigned listings" },
  { value: "photos.manage", label: "Manage photographs" },
  { value: "properties.price", label: "Update prices" },
  { value: "properties.availability", label: "Update availability" },
  { value: "properties.pause", label: "Pause and resume listings" },
  { value: "properties.renew", label: "Renew listings" },
  { value: "properties.rented", label: "Mark properties rented" },
  { value: "analytics.view", label: "View assigned performance" },
  { value: "inquiries.respond", label: "Respond to inquiries" },
  { value: "notifications.view", label: "View listing notifications" },
  { value: "drafts.manage", label: "Manage listing drafts" },
];

export const DEFAULT_REPRESENTATIVE_PERMISSIONS: RepresentativePermission[] = [
  "properties.view",
  "properties.availability",
  "notifications.view",
];

const REP_PERMISSION_SET = new Set<string>(
  REPRESENTATIVE_PERMISSION_CATALOG.map((item) => item.value),
);

export function parseRepresentativePermissions(
  raw: string | null | undefined,
): RepresentativePermission[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RepresentativePermission =>
        typeof item === "string" && REP_PERMISSION_SET.has(item),
    );
  } catch {
    return [];
  }
}

export type LandlordContext = {
  user: typeof users.$inferSelect;
  roles: string[];
  memberships: {
    id: string;
    role: string;
    status: string;
    organizationId: string;
    organizationName: string;
    ownerUserId: string;
    organizationStatus: string;
  }[];
};

export async function getLandlordContext(
  phoneNumber: string,
): Promise<LandlordContext | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.phoneNumber, phoneNumber),
  });
  if (!user || user.status !== "active") return null;

  const [roles, memberships] = await Promise.all([
    db
      .select({ role: userRoles.role })
      .from(userRoles)
      .where(eq(userRoles.userId, user.id)),
    db
      .select({
        id: landlordMemberships.id,
        role: landlordMemberships.role,
        status: landlordMemberships.status,
        organizationId: landlordOrganizations.id,
        organizationName: landlordOrganizations.name,
        ownerUserId: landlordOrganizations.ownerUserId,
        organizationStatus: landlordOrganizations.status,
      })
      .from(landlordMemberships)
      .innerJoin(
        landlordOrganizations,
        eq(landlordMemberships.organizationId, landlordOrganizations.id),
      )
      .where(eq(landlordMemberships.userId, user.id))
      .orderBy(asc(landlordOrganizations.name)),
  ]);

  return { user, roles: roles.map((row) => row.role), memberships };
}

export async function getAccessibleListings(phoneNumber: string) {
  const context = await getLandlordContext(phoneNumber);
  if (!context) return { context: null, listingIds: [] as string[] };

  const ownerOrgIds = context.memberships
    .filter((m) => m.role === "owner" && m.status === "active")
    .map((m) => m.organizationId);
  const representativeMembershipIds = context.memberships
    .filter((m) => m.role === "representative" && m.status === "active")
    .map((m) => m.id);

  const conditions = [
    eq(listings.landlordUserId, context.user.id),
    ownerOrgIds.length > 0
      ? inArray(listings.organizationId, ownerOrgIds)
      : undefined,
  ].filter((condition): condition is NonNullable<typeof condition> =>
    Boolean(condition),
  );

  const ownerListings =
    conditions.length > 0
      ? await db
          .select({ id: listings.id })
          .from(listings)
          .where(or(...conditions))
      : [];

  const representativeListings =
    representativeMembershipIds.length > 0
      ? await db
          .select({ id: representativeAssignments.listingId })
          .from(representativeAssignments)
          .where(
            and(
              inArray(
                representativeAssignments.membershipId,
                representativeMembershipIds,
              ),
              eq(representativeAssignments.status, "active"),
            ),
          )
      : [];

  return {
    context,
    listingIds: Array.from(
      new Set([
        ...ownerListings.map((row) => row.id),
        ...representativeListings.map((row) => row.id),
      ]),
    ),
  };
}

export async function getPermittedListings(
  phoneNumber: string,
  permission: RepresentativePermission,
) {
  const { context, listingIds } = await getAccessibleListings(phoneNumber);
  if (!context) return { context: null, listingIds: [] as string[] };
  const isOwner = context.memberships.some(
    (membership) =>
      membership.role === "owner" &&
      membership.status === "active" &&
      membership.organizationStatus === "active",
  );
  if (isOwner) return { context, listingIds };

  const checks = await Promise.all(
    listingIds.map(async (id) => ({
      id,
      allowed: (await authorizeListingAction(phoneNumber, id, permission))
        .allowed,
    })),
  );
  return {
    context,
    listingIds: checks.filter((check) => check.allowed).map((check) => check.id),
  };
}

export type ListingAuthorization = {
  allowed: boolean;
  reason:
    | "allowed"
    | "not_authenticated"
    | "not_found"
    | "not_assigned"
    | "assignment_inactive"
    | "permission_denied";
  listing?: typeof listings.$inferSelect;
  isOwner: boolean;
  membershipId: string | null;
  assignmentId: string | null;
  organizationId: string | null;
};

export async function authorizeListingAction(
  phoneNumber: string | null,
  listingId: string,
  permission: RepresentativePermission,
): Promise<ListingAuthorization> {
  if (!phoneNumber) {
    return {
      allowed: false,
      reason: "not_authenticated",
      isOwner: false,
      membershipId: null,
      assignmentId: null,
      organizationId: null,
    };
  }

  const user = await db.query.users.findFirst({
    where: eq(users.phoneNumber, phoneNumber),
  });
  if (!user || user.status !== "active") {
    return {
      allowed: false,
      reason: "not_authenticated",
      isOwner: false,
      membershipId: null,
      assignmentId: null,
      organizationId: null,
    };
  }

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
  });
  if (!listing) {
    return {
      allowed: false,
      reason: "not_found",
      isOwner: false,
      membershipId: null,
      assignmentId: null,
      organizationId: null,
    };
  }

  if (!listing.organizationId) {
    const isLegacyOwner = listing.landlordPhone === phoneNumber;
    return {
      allowed: isLegacyOwner,
      reason: isLegacyOwner ? "allowed" : "not_assigned",
      listing,
      isOwner: isLegacyOwner,
      membershipId: null,
      assignmentId: null,
      organizationId: null,
    };
  }

  const ownerMembership = await db.query.landlordMemberships.findFirst({
    where: and(
      eq(landlordMemberships.organizationId, listing.organizationId),
      eq(landlordMemberships.userId, user.id),
      eq(landlordMemberships.role, "owner"),
      eq(landlordMemberships.status, "active"),
    ),
    columns: { id: true },
  });
  if (ownerMembership) {
    return {
      allowed: true,
      reason: "allowed",
      listing,
      isOwner: true,
      membershipId: ownerMembership.id,
      assignmentId: null,
      organizationId: listing.organizationId,
    };
  }

  const memberships = await db
    .select({
      id: landlordMemberships.id,
      status: landlordMemberships.status,
      expiresAt: landlordMemberships.inviteExpiresAt,
    })
    .from(landlordMemberships)
    .where(
      and(
        eq(landlordMemberships.organizationId, listing.organizationId),
        eq(landlordMemberships.userId, user.id),
        eq(landlordMemberships.role, "representative"),
      ),
    );

  const activeMembership = memberships.find(
    (membership) =>
      membership.status === "active" &&
      (membership.expiresAt == null || membership.expiresAt > new Date()),
  );
  if (!activeMembership) {
    return {
      allowed: false,
      reason: "not_assigned",
      listing,
      isOwner: false,
      membershipId: null,
      assignmentId: null,
      organizationId: listing.organizationId,
    };
  }

  const assignment = await db.query.representativeAssignments.findFirst({
    where: and(
      eq(representativeAssignments.membershipId, activeMembership.id),
      eq(representativeAssignments.listingId, listing.id),
    ),
  });
  if (!assignment) {
    return {
      allowed: false,
      reason: "not_assigned",
      listing,
      isOwner: false,
      membershipId: activeMembership.id,
      assignmentId: null,
      organizationId: listing.organizationId,
    };
  }
  if (assignment.status !== "active") {
    return {
      allowed: false,
      reason: "assignment_inactive",
      listing,
      isOwner: false,
      membershipId: activeMembership.id,
      assignmentId: assignment.id,
      organizationId: listing.organizationId,
    };
  }

  const permissions = parseRepresentativePermissions(assignment.permissions);
  return {
    allowed: permissions.includes(permission),
    reason: permissions.includes(permission) ? "allowed" : "permission_denied",
    listing,
    isOwner: false,
    membershipId: activeMembership.id,
    assignmentId: assignment.id,
    organizationId: listing.organizationId,
  };
}

export async function authorizeOrganizationCreate(
  phoneNumber: string,
  organizationId: string,
  permission: RepresentativePermission = "properties.create",
): Promise<{ allowed: boolean; membershipId: string | null }> {
  const user = await db.query.users.findFirst({
    where: eq(users.phoneNumber, phoneNumber),
    columns: { id: true, status: true },
  });
  if (!user || user.status !== "active") {
    return { allowed: false, membershipId: null };
  }

  const membership = await db.query.landlordMemberships.findFirst({
    where: and(
      eq(landlordMemberships.organizationId, organizationId),
      eq(landlordMemberships.userId, user.id),
      eq(landlordMemberships.status, "active"),
    ),
  });
  if (!membership) return { allowed: false, membershipId: null };
  if (membership.role === "owner") {
    return { allowed: true, membershipId: membership.id };
  }
  if (membership.role !== "representative") {
    return { allowed: false, membershipId: membership.id };
  }

  const assignments = await db
    .select({ permissions: representativeAssignments.permissions })
    .from(representativeAssignments)
    .where(
      and(
        eq(representativeAssignments.membershipId, membership.id),
        eq(representativeAssignments.status, "active"),
      ),
    );
  const allowed =
    parseRepresentativePermissions(membership.assignmentPlan).includes(
      permission,
    ) ||
    assignments.some((assignment) =>
      parseRepresentativePermissions(assignment.permissions).includes(
        permission,
      ),
    );
  return { allowed, membershipId: membership.id };
}

export async function ownerOwnsOrganization(
  phoneNumber: string,
  organizationId: string,
): Promise<boolean> {
  const user = await db.query.users.findFirst({
    where: eq(users.phoneNumber, phoneNumber),
    columns: { id: true },
  });
  if (!user) return false;
  const membership = await db.query.landlordMemberships.findFirst({
    where: and(
      eq(landlordMemberships.organizationId, organizationId),
      eq(landlordMemberships.userId, user.id),
      eq(landlordMemberships.role, "owner"),
      eq(landlordMemberships.status, "active"),
    ),
    columns: { id: true },
  });
  return Boolean(membership);
}
