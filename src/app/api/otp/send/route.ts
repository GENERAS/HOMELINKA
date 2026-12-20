import { and, eq, gte } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { phoneOtps, seekers } from "@/db/schema";
import { OTP_TTL_MINUTES, generateOtp, hashOtp, otpExpiry } from "@/lib/otp";
import { sendSms } from "@/lib/notify";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";

export async function POST(req: Request) {
  let body: { phone?: string; purpose?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const phone = normalizePhone(String(body.phone ?? ""));
  const purpose = String(body.purpose ?? "verify").slice(0, 32);

  if (!isRwandanPhone(phone)) {
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  }

  const seeker = await db.query.seekers.findFirst({
    where: eq(seekers.phoneNumber, phone),
    columns: { isBlocked: true },
  });
  if (seeker?.isBlocked) {
    return NextResponse.json({ error: "blocked" }, { status: 403 });
  }

  const windowStart = new Date(Date.now() - 10 * 60 * 1000);
  const recent = await db
    .select({ id: phoneOtps.id })
    .from(phoneOtps)
    .where(
      and(
        eq(phoneOtps.phoneNumber, phone),
        gte(phoneOtps.createdAt, windowStart),
      ),
    );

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

  await sendSms(
    phone,
    `HomeLinka code ${code}. Expires in ${OTP_TTL_MINUTES} minutes. Never share it.`,
  );

  const exposeCode =
    process.env.OTP_DEBUG === "true" || process.env.NODE_ENV !== "production";

  return NextResponse.json({
    ok: true,
    expiresInMinutes: OTP_TTL_MINUTES,
    ...(exposeCode ? { debugCode: code } : {}),
  });
}
