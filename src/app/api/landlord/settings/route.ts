import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { getSeekerPhone } from "@/lib/seeker-session";

export async function PATCH(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: {
    fullName?: unknown;
    email?: unknown;
    preferredLanguage?: unknown;
    contactPreference?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const fullName = String(body.fullName ?? "").trim().slice(0, 120);
  if (fullName.length < 2) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  }

  const emailRaw = String(body.email ?? "").trim().slice(0, 200);
  const email = emailRaw || null;
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  const preferredLanguage = ["rw", "en", "fr"].includes(
    String(body.preferredLanguage ?? ""),
  )
    ? String(body.preferredLanguage)
    : "rw";
  const contactPreference = ["phone", "email", "whatsapp"].includes(
    String(body.contactPreference ?? ""),
  )
    ? String(body.contactPreference)
    : "phone";

  await db
    .update(users)
    .set({
      fullName,
      email,
      preferredLanguage,
      contactPreference,
      updatedAt: new Date(),
    })
    .where(eq(users.phoneNumber, phone));

  return NextResponse.json({ ok: true });
}
