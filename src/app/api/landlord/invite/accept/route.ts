import { and, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { landlordMemberships } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getSeekerPhone } from "@/lib/seeker-session";
import { hashInviteToken } from "@/lib/staff-auth";
import { addUserRole, ensureUserForPhone } from "@/lib/users";

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const token = String(body.token ?? "");
  if (!token) {
    return NextResponse.json({ error: "invalid_token" }, { status: 400 });
  }
  const membership = await db.query.landlordMemberships.findFirst({
    where: and(
      eq(landlordMemberships.inviteTokenHash, hashInviteToken(token)),
      eq(landlordMemberships.status, "invited"),
      gt(landlordMemberships.inviteExpiresAt, new Date()),
    ),
  });
  if (!membership) {
    return NextResponse.json({ error: "invite_expired" }, { status: 410 });
  }
  if (membership.phoneNumber !== phone) {
    return NextResponse.json({ error: "phone_mismatch" }, { status: 403 });
  }
  const user = await ensureUserForPhone(phone);
  if (user.id !== membership.userId) {
    return NextResponse.json({ error: "invite_mismatch" }, { status: 403 });
  }

  await db
    .update(landlordMemberships)
    .set({
      status: "active",
      acceptedAt: new Date(),
      inviteTokenHash: null,
      inviteExpiresAt: null,
      updatedAt: new Date(),
    })
    .where(eq(landlordMemberships.id, membership.id));
  await addUserRole(user.id, "representative", "landlord_invite_accepted");

  await writeAudit({
    actor: phone,
    actorId: user.id,
    actorRole: "representative",
    action: "landlord.representative_invite_accepted",
    entityType: "landlord_membership",
    entityId: membership.id,
    previousValue: { status: "invited" },
    newValue: { status: "active", organizationId: membership.organizationId },
  });

  return NextResponse.json({ ok: true, organizationId: membership.organizationId });
}
