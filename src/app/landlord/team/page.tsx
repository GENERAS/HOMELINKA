import { and, desc, eq, inArray, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import {
  auditLogs,
  landlordMemberships,
  listings,
  representativeAssignments,
  users,
} from "@/db/schema";
import {
  DEFAULT_REPRESENTATIVE_PERMISSIONS,
  REPRESENTATIVE_PERMISSION_CATALOG,
  getLandlordContext,
  parseRepresentativePermissions,
} from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Panel, formatDate } from "@/components/landlord/ui";

import { TeamManager } from "./team-manager";

async function TeamPage() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");
  const ownerMembership = context.memberships.find(
    (membership) =>
      membership.role === "owner" &&
      membership.status === "active" &&
      membership.organizationStatus === "active",
  );
  const organization = ownerMembership ?? context.memberships[0];
  if (!organization) redirect("/landlord/onboarding");

  const members = await db
    .select({
      id: landlordMemberships.id,
      userId: landlordMemberships.userId,
      role: landlordMemberships.role,
      status: landlordMemberships.status,
      phoneNumber: landlordMemberships.phoneNumber,
      assignmentPlan: landlordMemberships.assignmentPlan,
      inviteExpiresAt: landlordMemberships.inviteExpiresAt,
      fullName: users.fullName,
    })
    .from(landlordMemberships)
    .innerJoin(users, eq(users.id, landlordMemberships.userId))
    .where(eq(landlordMemberships.organizationId, organization.organizationId))
    .orderBy(landlordMemberships.createdAt);

  const membershipIds = members.map((member) => member.id);
  const memberUserIds = members.map((member) => member.userId);
  const [assignments, organizationListings] = await Promise.all([
    membershipIds.length > 0
      ? db
          .select({
            id: representativeAssignments.id,
            membershipId: representativeAssignments.membershipId,
            listingId: representativeAssignments.listingId,
            status: representativeAssignments.status,
            permissions: representativeAssignments.permissions,
            title: listings.title,
          })
          .from(representativeAssignments)
          .innerJoin(listings, eq(listings.id, representativeAssignments.listingId))
          .where(
            and(
              inArray(representativeAssignments.membershipId, membershipIds),
              eq(representativeAssignments.status, "active"),
            ),
          )
      : [],
    db
      .select({
        id: listings.id,
        title: listings.title,
        status: listings.status,
      })
      .from(listings)
      .where(eq(listings.organizationId, organization.organizationId)),
  ]);

  const organizationListingIds = organizationListings.map((row) => row.id);
  const activityConditions = [
    membershipIds.length > 0
      ? and(
          eq(auditLogs.entityType, "landlord_membership"),
          inArray(auditLogs.entityId, membershipIds),
        )
      : undefined,
    organizationListingIds.length > 0
      ? and(
          eq(auditLogs.entityType, "representative_assignment"),
          inArray(auditLogs.entityId, organizationListingIds),
        )
      : undefined,
    memberUserIds.length > 0
      ? inArray(auditLogs.actorId, memberUserIds)
      : undefined,
  ].filter((condition): condition is NonNullable<typeof condition> =>
    Boolean(condition),
  );
  const activity =
    activityConditions.length > 0
      ? await db.query.auditLogs.findMany({
          where: or(...activityConditions),
          orderBy: [desc(auditLogs.createdAt)],
          limit: 12,
        })
      : [];
  const nameById = new Map(
    members.map((member) => [
      member.userId,
      member.fullName ?? member.phoneNumber,
    ]),
  );

  const ACTIVITY_LABELS: Record<string, string> = {
    "landlord.representative_invited": "Invited a representative",
    "landlord.representative_reinvited": "Resent an invitation",
    "landlord.representative_revoked": "Revoked access",
    "landlord.representative_permissions_changed": "Updated permissions",
    "landlord.representative_assigned": "Assigned a property",
    "landlord.representative_unassigned": "Unassigned a property",
  };

  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Management
        </p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
          My team
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          {organization.organizationName} · manage who can access this
          portfolio.
        </p>
      </div>
      {!ownerMembership ? (
        <div className="rounded-xl border border-[#E5EAE7] bg-white p-4 text-xs text-[#78847F]">
          Only the organization owner can manage team access.
        </div>
      ) : (
        <TeamManager
          organizationId={organization.organizationId}
          permissionCatalog={REPRESENTATIVE_PERMISSION_CATALOG}
          defaultPermissions={DEFAULT_REPRESENTATIVE_PERMISSIONS}
          members={members.map((member) => ({
            ...member,
            permissions:
              parseRepresentativePermissions(member.assignmentPlan).length > 0
                ? parseRepresentativePermissions(member.assignmentPlan)
                : DEFAULT_REPRESENTATIVE_PERMISSIONS,
            inviteExpiresAt:
              member.inviteExpiresAt?.toISOString() ?? null,
            assignments: assignments
              .filter((assignment) => assignment.membershipId === member.id)
              .map((assignment) => ({
                listingId: assignment.listingId,
                title: assignment.title,
                permissions: parseRepresentativePermissions(
                  assignment.permissions,
                ),
              })),
          }))}
          listings={organizationListings}
        />
      )}

      <Panel
        title="Recent team activity"
        description="Invitations, permissions, and property assignments."
      >
        {activity.length === 0 ? (
          <p className="text-xs text-[#78847F]">
            No team activity yet. Invitations and assignment changes will appear
            here.
          </p>
        ) : (
          <ul className="space-y-2">
            {activity.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] pb-2 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#26332F]">
                    {ACTIVITY_LABELS[entry.action] ??
                      entry.action.replaceAll(/[._]/g, " ")}
                  </p>
                  <p className="text-[10px] text-[#78847F]">
                    {entry.actorId
                      ? (nameById.get(entry.actorId) ?? "Team member")
                      : "System"}
                  </p>
                </div>
                <time className="shrink-0 text-[10px] text-[#9AA5A0]">
                  {formatDate(entry.createdAt, true)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </main>
  );
}

export default function LandlordTeamPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-52 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <TeamPage />
    </Suspense>
  );
}
