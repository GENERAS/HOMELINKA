import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { seekers } from "@/db/schema";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  RENTER_CONTACT_METHODS,
  RENTER_LANGUAGES,
  ensureSeeker,
} from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  return value.trim().slice(0, max) || null;
}

export async function PATCH(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const fullName =
    body.fullName === undefined ? undefined : cleanText(body.fullName, 120);
  if (body.fullName !== undefined && (!fullName || fullName.length < 2)) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  }

  const email =
    body.email === undefined
      ? undefined
      : body.email === "" || body.email === null
        ? null
        : cleanText(body.email, 160)?.toLowerCase() ?? null;
  if (email && !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  const photoUrl =
    body.profilePhotoUrl === undefined
      ? undefined
      : cleanText(body.profilePhotoUrl, 500);
  if (photoUrl && !/^https?:\/\//i.test(photoUrl)) {
    return NextResponse.json({ error: "invalid_photo_url" }, { status: 400 });
  }

  const language =
    body.preferredLanguage === undefined
      ? undefined
      : String(body.preferredLanguage);
  if (
    language !== undefined &&
    !RENTER_LANGUAGES.includes(language as (typeof RENTER_LANGUAGES)[number])
  ) {
    return NextResponse.json({ error: "invalid_language" }, { status: 400 });
  }

  const contactPreference =
    body.contactPreference === undefined
      ? undefined
      : String(body.contactPreference);
  if (
    contactPreference !== undefined &&
    !RENTER_CONTACT_METHODS.includes(
      contactPreference as (typeof RENTER_CONTACT_METHODS)[number],
    )
  ) {
    return NextResponse.json({ error: "invalid_contact" }, { status: 400 });
  }

  let rentalPreferences: string | undefined;
  if (body.rentalPreferences !== undefined) {
    if (
      typeof body.rentalPreferences !== "object" ||
      body.rentalPreferences === null ||
      Array.isArray(body.rentalPreferences)
    ) {
      return NextResponse.json(
        { error: "invalid_rental_preferences" },
        { status: 400 },
      );
    }
    rentalPreferences = JSON.stringify(body.rentalPreferences).slice(0, 3000);
  }

  let notificationPreferences: string | undefined;
  if (body.notificationPreferences !== undefined) {
    const raw = body.notificationPreferences;
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      return NextResponse.json(
        { error: "invalid_notification_preferences" },
        { status: 400 },
      );
    }
    const merged = {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      ...Object.fromEntries(
        Object.entries(raw as Record<string, unknown>)
          .filter(([, value]) => typeof value === "boolean")
          .slice(0, 20),
      ),
    };
    notificationPreferences = JSON.stringify(merged);
  }

  await ensureSeeker(phone);

  await db
    .update(seekers)
    .set({
      ...(fullName !== undefined ? { fullName } : {}),
      ...(email !== undefined ? { email } : {}),
      ...(photoUrl !== undefined ? { profilePhotoUrl: photoUrl } : {}),
      ...(language !== undefined ? { preferredLanguage: language } : {}),
      ...(contactPreference !== undefined ? { contactPreference } : {}),
      ...(rentalPreferences !== undefined ? { rentalPreferences } : {}),
      ...(notificationPreferences !== undefined
        ? { notificationPreferences }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(seekers.phoneNumber, phone));

  return NextResponse.json({ ok: true });
}
