import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { savedSearches } from "@/db/schema";
import { getSeekerPhone } from "@/lib/seeker-session";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FREQUENCIES = new Set(["instant", "daily", "weekly"]);

function cleanName(value: unknown) {
  return String(value ?? "").trim().slice(0, 80);
}

function cleanFilters(value: unknown): string | null {
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => typeof item === "string" && item.length <= 120)
    .slice(0, 30);
  return JSON.stringify(Object.fromEntries(entries)).slice(0, 3000);
}

export async function GET() {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const items = await db.query.savedSearches.findMany({
    where: eq(savedSearches.seekerPhone, phone),
    orderBy: [desc(savedSearches.createdAt)],
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: {
    name?: string;
    filters?: unknown;
    alertsEnabled?: boolean;
    frequency?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const name = cleanName(body.name);
  const filters = cleanFilters(body.filters);
  if (name.length < 2 || !filters) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const frequency = FREQUENCIES.has(String(body.frequency))
    ? String(body.frequency)
    : "daily";

  const inserted = await db
    .insert(savedSearches)
    .values({
      seekerPhone: phone,
      name,
      filters,
      alertsEnabled: Boolean(body.alertsEnabled),
      frequency,
    })
    .returning({ id: savedSearches.id });

  return NextResponse.json({ ok: true, id: inserted[0]?.id ?? null });
}

export async function PATCH(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: {
    id?: string;
    name?: string;
    filters?: unknown;
    alertsEnabled?: boolean;
    frequency?: string;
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
  if (body.name !== undefined && cleanName(body.name).length < 2) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  }
  if (body.frequency !== undefined && !FREQUENCIES.has(String(body.frequency))) {
    return NextResponse.json({ error: "invalid_frequency" }, { status: 400 });
  }
  const filters =
    body.filters === undefined ? undefined : cleanFilters(body.filters);
  if (body.filters !== undefined && !filters) {
    return NextResponse.json({ error: "invalid_filters" }, { status: 400 });
  }

  const updated = await db
    .update(savedSearches)
    .set({
      ...(body.name !== undefined ? { name: cleanName(body.name) } : {}),
      ...(filters !== undefined ? { filters: filters! } : {}),
      ...(body.alertsEnabled !== undefined
        ? { alertsEnabled: Boolean(body.alertsEnabled) }
        : {}),
      ...(body.frequency !== undefined
        ? { frequency: String(body.frequency) }
        : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(savedSearches.id, id),
        eq(savedSearches.seekerPhone, phone),
      ),
    )
    .returning({ id: savedSearches.id });

  if (updated.length === 0) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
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
    .delete(savedSearches)
    .where(
      and(
        eq(savedSearches.id, id),
        eq(savedSearches.seekerPhone, phone),
      ),
    );
  return NextResponse.json({ ok: true });
}
