import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { emailOtps, phoneOtps } from "@/db/schema";
import {
  OTP_MAX_ATTEMPTS,
  isValidEmail,
  normalizeEmail,
  otpMatches,
  signContactToken,
  type OtpChannel,
} from "@/lib/otp";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";
import { setSeekerSession } from "@/lib/seeker-session";
import { ensureUserForIdentity } from "@/lib/users";

export async function POST(req: Request) {
  let body: {
    phone?: string;
    email?: string;
    channel?: string;
    code?: string;
    purpose?: string;
    fullName?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const code = String(body.code ?? "").replace(/\D/g, "").slice(0, 6);
  const purpose = String(body.purpose ?? "verify").slice(0, 32);
  const fullName = String(body.fullName ?? "").trim().slice(0, 100);
  const requested = String(body.channel ?? "").toLowerCase();
  const channel: OtpChannel =
    requested === "email" || (!requested && body.email && !body.phone) ? "email" : "phone";

  if (code.length !== 6) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  if (channel === "phone") {
    const phone = normalizePhone(String(body.phone ?? ""));
    if (!isRwandanPhone(phone)) {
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
    if (!otp) return NextResponse.json({ error: "code_expired" }, { status: 400 });
    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      return NextResponse.json({ error: "too_many_attempts" }, { status: 429 });
    }
    if (!otpMatches(phone, code, otp.codeHash)) {
      await db.update(phoneOtps).set({ attempts: sql`${phoneOtps.attempts} + 1` }).where(eq(phoneOtps.id, otp.id));
      return NextResponse.json({ error: "invalid_code" }, { status: 400 });
    }

    await db.update(phoneOtps).set({ consumedAt: new Date() }).where(eq(phoneOtps.id, otp.id));
    await ensureUserForIdentity({ phoneNumber: phone }, { fullName: fullName || null });
    await setSeekerSession({ channel: "phone", value: phone });

    return NextResponse.json({
      ok: true,
      channel,
      phone,
      verificationToken: signContactToken("phone", phone),
    });
  }

  const email = normalizeEmail(String(body.email ?? ""));
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const otp = await db.query.emailOtps.findFirst({
    where: and(
      eq(emailOtps.email, email),
      eq(emailOtps.purpose, purpose),
      isNull(emailOtps.consumedAt),
      gt(emailOtps.expiresAt, new Date()),
    ),
    orderBy: [desc(emailOtps.createdAt)],
  });
  if (!otp) return NextResponse.json({ error: "code_expired" }, { status: 400 });
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    return NextResponse.json({ error: "too_many_attempts" }, { status: 429 });
  }
  if (!otpMatches(email, code, otp.codeHash)) {
    await db.update(emailOtps).set({ attempts: sql`${emailOtps.attempts} + 1` }).where(eq(emailOtps.id, otp.id));
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  await db.update(emailOtps).set({ consumedAt: new Date() }).where(eq(emailOtps.id, otp.id));
  await ensureUserForIdentity({ email }, { fullName: fullName || null });
  await setSeekerSession({ channel: "email", value: email });

  return NextResponse.json({
    ok: true,
    channel,
    email,
    verificationToken: signContactToken("email", email),
  });
}
