import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { phoneOtps } from "@/db/schema";
import {
  OTP_MAX_ATTEMPTS,
  otpMatches,
  signPhoneToken,
} from "@/lib/otp";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";
import { setSeekerSession } from "@/lib/seeker-session";
import { ensureUserForPhone } from "@/lib/users";

export async function POST(req: Request) {
  let body: {
    phone?: string;
    code?: string;
    purpose?: string;
    fullName?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const phone = normalizePhone(String(body.phone ?? ""));
  const code = String(body.code ?? "").replace(/\D/g, "").slice(0, 6);
  const purpose = String(body.purpose ?? "verify").slice(0, 32);
  const fullName = String(body.fullName ?? "").trim().slice(0, 100);

  if (!isRwandanPhone(phone) || code.length !== 6) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const otp = await db.query.phoneOtps.findFirst({
    where: and(
      eq(phoneOtps.phoneNumber, phone),
      eq(phoneOtps.purpose, purpose),
      isNull(phoneOtps.consumedAt),
      gt(phoneOtps.expiresAt, new Date()),
    ),
    orderBy: [desc(phoneOtps.createdAt)],
  });

  if (!otp) {
    return NextResponse.json({ error: "code_expired" }, { status: 400 });
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: "too_many_attempts" },
      { status: 429 },
    );
  }

  if (!otpMatches(phone, code, otp.codeHash)) {
    await db
      .update(phoneOtps)
      .set({ attempts: sql`${phoneOtps.attempts} + 1` })
      .where(eq(phoneOtps.id, otp.id));
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  await db
    .update(phoneOtps)
    .set({ consumedAt: new Date() })
    .where(eq(phoneOtps.id, otp.id));

  await ensureUserForPhone(phone, { fullName: fullName || null });
  await setSeekerSession(phone);

  return NextResponse.json({
    ok: true,
    phone,
    verificationToken: signPhoneToken(phone),
  });
}
