import { and, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { staff } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { hashInviteToken, hashPassword, verifyPasswordHash } from "@/lib/staff-auth";

export async function POST(req: Request) {
  let body: { token?: string; password?: string; name?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const token = String(body.token ?? "").trim();
  const password = String(body.password ?? "");
  if (token.length < 20) {
    return NextResponse.json({ error: "invalid_token" }, { status: 400 });
  }
  if (password.length < 10) {
    return NextResponse.json({ error: "password_too_short" }, { status: 400 });
  }

  const member = await db.query.staff.findFirst({
    where: and(
      eq(staff.inviteTokenHash, hashInviteToken(token)),
      eq(staff.invitationStatus, "invited"),
      gt(staff.inviteExpiresAt, new Date()),
    ),
    columns: {
      id: true,
      name: true,
      identifier: true,
      invitationStatus: true,
      passwordHash: true,
    },
  });
  if (!member) {
    return NextResponse.json(
      { error: "invite_invalid_or_expired" },
      { status: 400 },
    );
  }
  if (member.passwordHash && verifyPasswordHash(password, member.passwordHash)) {
    return NextResponse.json(
      { error: "password_must_be_different" },
      { status: 400 },
    );
  }

  const name = String(body.name ?? "").trim().slice(0, 120);
  await db
    .update(staff)
    .set({
      passwordHash: hashPassword(password),
      name: name || member.name,
      isActive: true,
      invitationStatus: "active",
      inviteTokenHash: null,
      inviteExpiresAt: null,
      acceptedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(staff.id, member.id));

  await writeAudit({
    actor: `invite:${member.id}`,
    action: "staff.invite_accepted",
    entityType: "staff",
    entityId: member.id,
  });

  return NextResponse.json({ ok: true, identifier: member.identifier });
}
