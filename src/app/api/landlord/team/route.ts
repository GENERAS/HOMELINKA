import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  landlordMemberships,
  listings,
  representativeAssignments,
} from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import {
  DEFAULT_REPRESENTATIVE_PERMISSIONS,
  REPRESENTATIVE_PERMISSION_CATALOG,
  getLandlordContext,
  type RepresentativePermission,
} from "@/lib/landlord-auth";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";
import { getSeekerPhone } from "@/lib/seeker-session";
import { createInviteToken, hashInviteToken } from "@/lib/staff-auth";
import { ensureUserForPhone } from "@/lib/users";

const PERMISSION_VALUES = new Set<string>(
  REPRESENTATIVE_PERMISSION_CATALOG.map((item) => item.value),
);

function permissions(value: unknown): RepresentativePermission[] {
  if (!Array.isArray(value)) return DEFAULT_REPRESENTATIVE_PERMISSIONS;
  const selected = value.filter(
    (item): item is RepresentativePermission =>
      typeof item === "string" && PERMISSION_VALUES.has(item),
  );
  return selected.length > 0 ? selected : DEFAULT_REPRESENTATIVE_PERMISSIONS;
}

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }
  const context = await getLandlordContext(phone);
  if (!context) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const action = String(body.action ?? "");
  const organizationId = String(body.organizationId ?? "");
  const ownerMembership = context.memberships.find(
    (membership) =>
      membership.organizationId === organizationId &&
      membership.role === "owner" &&
      membership.status === "active" &&
      membership.organizationStatus === "active",
  );
  if (!ownerMembership) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  if (action === "invite" || action === "resend_invite") {
    const invitePhone = normalizePhone(String(body.phone ?? ""));
    if (!isRwandanPhone(invitePhone)) {
      return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
    }
    if (invitePhone === phone) {
      return NextResponse.json({ error: "cannot_invite_owner" }, { status: 400 });
    }
    const fullName = String(body.name ?? "").trim().slice(0, 120) || "Representative";
    const user = await ensureUserForPhone(invitePhone, { fullName });
    const existing = await db.query.landlordMemberships.findFirst({
      where: and(
        eq(landlordMemberships.organizationId, organizationId),
        eq(landlordMemberships.userId, user.id),
      ),
    });
    if (existing?.status === "active") {
      return NextResponse.json({ error: "already_member" }, { status: 409 });
    }
    const token = createInviteToken();
    const inviteTokenHash = hashInviteToken(token);
    const inviteExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const selected = permissions(body.permissions);
    if (existing) {
      await db
        .update(landlordMemberships)
        .set({
          status: "invited",
          role: "representative",
          phoneNumber: invitePhone,
          inviteTokenHash,
          inviteExpiresAt,
          assignmentPlan: JSON.stringify(selected),
          invitedByUserId: context.user.id,
          invitedAt: new Date(),
          acceptedAt: null,
          revokedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(landlordMemberships.id, existing.id));
    } else {
      await db.insert(landlordMemberships).values({
        organizationId,
        userId: user.id,
        role: "representative",
        status: "invited",
        phoneNumber: invitePhone,
        inviteTokenHash,
        inviteExpiresAt,
        assignmentPlan: JSON.stringify(selected),
        invitedByUserId: context.user.id,
        invitedAt: new Date(),
      });
    }
    await writeAudit({
      actor: phone,
      actorId: context.user.id,
      actorRole: "owner",
      action: action === "invite" ? "landlord.representative_invited" : "landlord.representative_reinvited",
      entityType: "landlord_membership",
      entityId: existing?.id ?? null,
      newValue: { phone: invitePhone, organizationId, permissions: selected },
    });
    return NextResponse.json({
      ok: true,
      invitePath: `/landlord/invite/${token}`,
      expiresAt: inviteExpiresAt.toISOString(),
    });
  }

  const membershipId = String(body.membershipId ?? "");
  const membership = membershipId
    ? await db.query.landlordMemberships.findFirst({
        where: and(
          eq(landlordMemberships.id, membershipId),
          eq(landlordMemberships.organizationId, organizationId),
        ),
      })
    : null;
  if (!membership) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (membership.role === "owner") {
    return NextResponse.json({ error: "cannot_modify_owner" }, { status: 400 });
  }

  if (action === "revoke_member") {
    await db
      .update(landlordMemberships)
      .set({ status: "revoked", revokedAt: new Date(), updatedAt: new Date() })
      .where(eq(landlordMemberships.id, membership.id));
    await db
      .update(representativeAssignments)
      .set({ status: "revoked", revokedAt: new Date(), updatedAt: new Date() })
      .where(eq(representativeAssignments.membershipId, membership.id));
    await writeAudit({
      actor: phone,
      actorId: context.user.id,
      actorRole: "owner",
      action: "landlord.representative_revoked",
      entityType: "landlord_membership",
      entityId: membership.id,
      previousValue: { status: membership.status },
      newValue: { status: "revoked" },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "set_permissions") {
    const selected = permissions(body.permissions);
    await db
      .update(landlordMemberships)
      .set({
        assignmentPlan: JSON.stringify(selected),
        updatedAt: new Date(),
      })
      .where(eq(landlordMemberships.id, membership.id));
    await db
      .update(representativeAssignments)
      .set({ permissions: JSON.stringify(selected), updatedAt: new Date() })
      .where(eq(representativeAssignments.membershipId, membership.id));
    await writeAudit({
      actor: phone,
      actorId: context.user.id,
      actorRole: "owner",
      action: "landlord.representative_permissions_changed",
      entityType: "landlord_membership",
      entityId: membership.id,
      newValue: { permissions: selected },
    });
    return NextResponse.json({ ok: true });
  }

  const listingId = String(body.listingId ?? "");
  if (action === "assign") {
    const listing = await db.query.listings.findFirst({
      where: and(
        eq(listings.id, listingId),
        eq(listings.organizationId, organizationId),
      ),
      columns: { id: true },
    });
    if (!listing) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    if (membership.status !== "active") {
      return NextResponse.json({ error: "not_active" }, { status: 400 });
    }
    const selected = permissions(body.permissions);
    await db
      .insert(representativeAssignments)
      .values({
        membershipId: membership.id,
        listingId: listing.id,
        permissions: JSON.stringify(selected),
        status: "active",
        assignedByUserId: context.user.id,
      })
      .onConflictDoUpdate({
        target: [
          representativeAssignments.membershipId,
          representativeAssignments.listingId,
        ],
        set: {
          permissions: JSON.stringify(selected),
          status: "active",
          revokedAt: null,
          assignedByUserId: context.user.id,
          updatedAt: new Date(),
        },
      });
    await writeAudit({
      actor: phone,
      actorId: context.user.id,
      actorRole: "owner",
      action: "landlord.representative_assigned",
      entityType: "representative_assignment",
      entityId: listing.id,
      newValue: { membershipId: membership.id, permissions: selected },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "remove_assignment") {
    await db
      .update(representativeAssignments)
      .set({ status: "revoked", revokedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(representativeAssignments.membershipId, membership.id),
          eq(representativeAssignments.listingId, listingId),
        ),
      );
    await writeAudit({
      actor: phone,
      actorId: context.user.id,
      actorRole: "owner",
      action: "landlord.representative_unassigned",
      entityType: "representative_assignment",
      entityId: listingId,
      newValue: { membershipId: membership.id },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "invalid_action" }, { status: 400 });
}
