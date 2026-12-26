import { and, eq, gte } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { emailOtps, phoneOtps, seekers } from "@/db/schema";
import { sendEmail, sendSms } from "@/lib/notify";
import {
  OTP_TTL_MINUTES,
  generateOtp,
  hashOtp,
  isValidEmail,
  normalizeEmail,
  otpExpiry,
  type OtpChannel,
} from "@/lib/otp";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";

export async function POST(req: Request) {
  let body: { phone?: string; email?: string; channel?: string; purpose?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const purpose = String(body.purpose ?? "verify").slice(0, 32);
  const requested = String(body.channel ?? "").toLowerCase();
  const channel: OtpChannel =
    requested === "email" || (!requested && body.email && !body.phone) ? "email" : "phone";

  if (channel === "phone") {
    const phone = normalizePhone(String(body.phone ?? ""));
    if (!isRwandanPhone(phone)) {
      return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
    }
    const seeker = await db.query.seekers.findFirst({
      where: eq(seekers.phoneNumber, phone),
      columns: { isBlocked: true },
    });
    if (seeker?.isBlocked) return NextResponse.json({ error: "blocked" }, { status: 403 });

    const windowStart = new Date(Date.now() - 10 * 60 * 1000);
    const recent = await db
      .select({ id: phoneOtps.id })
      .from(phoneOtps)
      .where(and(eq(phoneOtps.phoneNumber, phone), gte(phoneOtps.createdAt, windowStart)));
    if (recent.length >= 3) {
      return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
    }

    const code = generateOtp();
    await db.insert(phoneOtps).values({
      phoneNumber: phone,
      purpose,
      codeHash: hashOtp(phone, code),
      expiresAt: otpExpiry(),
    });
    await sendSms(phone, `HomeLinka code ${code}. Expires in ${OTP_TTL_MINUTES} minutes. Never share it.`);

    const exposeCode = process.env.OTP_DEBUG === "true" || process.env.NODE_ENV !== "production";
    return NextResponse.json({
      ok: true,
      channel,
      phone,
      expiresInMinutes: OTP_TTL_MINUTES,
      ...(exposeCode ? { debugCode: code } : {}),
    });
  }

  const email = normalizeEmail(String(body.email ?? ""));
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  const windowStart = new Date(Date.now() - 10 * 60 * 1000);
  const recent = await db
    .select({ id: emailOtps.id })
    .from(emailOtps)
    .where(and(eq(emailOtps.email, email), gte(emailOtps.createdAt, windowStart)));
  if (recent.length >= 3) {
    return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  }

  const code = generateOtp();
  await db.insert(emailOtps).values({
    email,
    purpose,
    codeHash: hashOtp(email, code),
    expiresAt: otpExpiry(),
  });
  await sendEmail(
    email,
    "Your HomeLinka verification code",
    `HomeLinka code ${code}. Expires in ${OTP_TTL_MINUTES} minutes. Never share it.`,
  );

  const exposeCode = process.env.OTP_DEBUG === "true" || process.env.NODE_ENV !== "production";
  return NextResponse.json({
    ok: true,
    channel,
    email,
    expiresInMinutes: OTP_TTL_MINUTES,
    ...(exposeCode ? { debugCode: code } : {}),
  });
}
