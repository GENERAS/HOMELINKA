import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  listings,
  renterActivities,
  renterActivityEvents,
} from "@/db/schema";
import { ACTIVITY_STAGES, ensureSeeker } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAGES = new Set<string>(ACTIVITY_STAGES.map((stage) => stage.value));

function cleanDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET() {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const rows = await db.query.renterActivities.findMany({
    where: eq(renterActivities.seekerPhone, phone),
    orderBy: [desc(renterActivities.updatedAt)],
    with: { events: true },
  });
  return NextResponse.json({ items: rows });
}

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: {
    listingId?: string;
    stage?: string;
    note?: string;
    viewingAt?: string;
    reminderAt?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const listingId = String(body.listingId ?? "");
  if (!UUID_RE.test(listingId)) {
    return NextResponse.json({ error: "invalid_listing" }, { status: 400 });
  }
  const stage = STAGES.has(String(body.stage))
    ? String(body.stage)
    : "interested";
  const note =
    typeof body.note === "string" ? body.note.trim().slice(0, 2000) || null : null;

  await ensureSeeker(phone);

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
    columns: { id: true, title: true },
  });
  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const inserted = await db
    .insert(renterActivities)
    .values({
      seekerPhone: phone,
      listingId,
      titleSnapshot: listing.title,
      stage,
      note,
      viewingAt: cleanDate(body.viewingAt),
      reminderAt: cleanDate(body.reminderAt),
    })
    .onConflictDoUpdate({
      target: [renterActivities.seekerPhone, renterActivities.listingId],
      set: {
        titleSnapshot: listing.title,
        stage,
        ...(note != null ? { note } : {}),
        ...(body.viewingAt !== undefined
          ? { viewingAt: cleanDate(body.viewingAt) }
          : {}),
        ...(body.reminderAt !== undefined
          ? { reminderAt: cleanDate(body.reminderAt) }
          : {}),
        updatedAt: new Date(),
      },
    })
    .returning({ id: renterActivities.id });

  const activityId = inserted[0]?.id;
  if (activityId) {
    await db
      .insert(renterActivityEvents)
      .values({ activityId, stage, note });
  }

  return NextResponse.json({ ok: true, id: activityId ?? null });
}

export async function PATCH(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: {
    id?: string;
    stage?: string;
    note?: string | null;
    viewingAt?: string | null;
    reminderAt?: string | null;
    decision?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const id = String(body.id ?? "");
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }
  if (body.stage !== undefined && !STAGES.has(String(body.stage))) {
    return NextResponse.json({ error: "invalid_stage" }, { status: 400 });
  }

  const stage = body.stage === undefined ? undefined : String(body.stage);
  const note =
    body.note === undefined
      ? undefined
      : typeof body.note === "string"
        ? body.note.trim().slice(0, 2000) || null
        : null;
  const decision =
    body.decision === undefined
      ? undefined
      : typeof body.decision === "string"
        ? body.decision.trim().slice(0, 40) || null
        : null;

  const updated = await db
    .update(renterActivities)
    .set({
      ...(stage !== undefined ? { stage } : {}),
      ...(note !== undefined ? { note } : {}),
      ...(decision !== undefined ? { decision } : {}),
      ...(body.viewingAt !== undefined
        ? { viewingAt: cleanDate(body.viewingAt) }
        : {}),
      ...(body.reminderAt !== undefined
        ? { reminderAt: cleanDate(body.reminderAt) }
        : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(renterActivities.id, id),
        eq(renterActivities.seekerPhone, phone),
      ),
    )
    .returning({ id: renterActivities.id });

  if (updated.length === 0) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (stage !== undefined) {
    await db
      .insert(renterActivityEvents)
      .values({ activityId: id, stage, note: note ?? null });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  await db
    .delete(renterActivities)
    .where(
      and(
        eq(renterActivities.id, id),
        eq(renterActivities.seekerPhone, phone),
      ),
    );
  return NextResponse.json({ ok: true });
}
