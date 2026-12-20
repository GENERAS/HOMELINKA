import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { staff } from "@/db/schema";
import {
  ADMIN_COOKIE,
  ADMIN_MAX_AGE,
  adminToken,
  createStaffSessionValue,
  normalizeIdentifier,
  verifyPassword,
  verifyPasswordHash,
} from "@/lib/staff-auth";
import { decryptMfaSecret, verifyTotp } from "@/lib/mfa";

export async function POST(req: Request) {
  let body: {
    identifier?: string;
    password?: string;
    mfaCode?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const identifier = normalizeIdentifier(String(body.identifier ?? ""));
  const password = String(body.password ?? "");
  let cookieValue: string | null = null;
  let role = "superadmin";

  if (!identifier) {
    if (!verifyPassword(password)) {
      return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
    }
    cookieValue = adminToken();
  } else {
    const member = await db.query.staff.findFirst({
      where: eq(staff.identifier, identifier),
      columns: {
        id: true,
        passwordHash: true,
        role: true,
        isActive: true,
        sessionVersion: true,
        invitationStatus: true,
        accessExpiresAt: true,
        mfaRequired: true,
        mfaEnabled: true,
        mfaSecret: true,
      },
    });

    if (
      !member ||
      !member.isActive ||
      !verifyPasswordHash(password, member.passwordHash)
    ) {
      return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
    }

    if (member.invitationStatus !== "active") {
      return NextResponse.json(
        { error: "account_not_active" },
        { status: 403 },
      );
    }
    if (member.accessExpiresAt && member.accessExpiresAt < new Date()) {
      return NextResponse.json({ error: "access_expired" }, { status: 403 });
    }
    if (member.mfaRequired && !member.mfaEnabled) {
      return NextResponse.json(
        { error: "mfa_enrollment_required" },
        { status: 403 },
      );
    }
    if (member.mfaEnabled) {
      if (!member.mfaSecret) {
        return NextResponse.json({ error: "mfa_misconfigured" }, { status: 403 });
      }
      const code = String(body.mfaCode ?? "").replace(/\D/g, "");
      if (!code) {
        return NextResponse.json(
          { error: "mfa_required" },
          { status: 401 },
        );
      }
      const secret = decryptMfaSecret(member.mfaSecret);
      if (!verifyTotp(secret, code)) {
        return NextResponse.json(
          { error: "invalid_mfa_code" },
          { status: 401 },
        );
      }
    }

    cookieValue = createStaffSessionValue(member.id, member.sessionVersion);
    role = member.role;
    await db
      .update(staff)
      .set({ lastLoginAt: new Date() })
      .where(eq(staff.id, member.id));
  }

  const res = NextResponse.json({ ok: true, role });
  res.cookies.set(ADMIN_COOKIE, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_MAX_AGE,
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.COOKIE_SECURE !== "false",
  });
  return res;
}
