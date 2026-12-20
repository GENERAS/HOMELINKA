import { and, asc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { savedCollections, savedProperties } from "@/db/schema";
import { getSeekerPhone } from "@/lib/seeker-session";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: savedCollections.id,
      name: savedCollections.name,
      createdAt: savedCollections.createdAt,
      count: sql<number>`count(${savedProperties.id})::int`,
    })
    .from(savedCollections)
    .leftJoin(
      savedProperties,
      eq(savedProperties.collectionId, savedCollections.id),
    )
    .where(eq(savedCollections.seekerPhone, phone))
    .groupBy(savedCollections.id)
    .orderBy(asc(savedCollections.name));

  return NextResponse.json({ items: rows });
}

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { name?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim().slice(0, 60);
  if (name.length < 2) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  }

  const existing = await db.query.savedCollections.findFirst({
    where: and(
      eq(savedCollections.seekerPhone, phone),
      eq(savedCollections.name, name),
    ),
    columns: { id: true },
  });
  if (existing) {
    return NextResponse.json({ error: "duplicate_name" }, { status: 409 });
  }

  const inserted = await db
    .insert(savedCollections)
    .values({ seekerPhone: phone, name })
    .returning({ id: savedCollections.id, name: savedCollections.name });

  return NextResponse.json({ ok: true, item: inserted[0] });
}

export async function PATCH(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { id?: string; name?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const id = String(body.id ?? "");
  const name = String(body.name ?? "").trim().slice(0, 60);
  if (!UUID_RE.test(id) || name.length < 2) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const updated = await db
    .update(savedCollections)
    .set({ name, updatedAt: new Date() })
    .where(
      and(
        eq(savedCollections.id, id),
        eq(savedCollections.seekerPhone, phone),
      ),
    )
    .returning({ id: savedCollections.id });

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
    .delete(savedCollections)
    .where(
      and(
        eq(savedCollections.id, id),
        eq(savedCollections.seekerPhone, phone),
      ),
    );

  return NextResponse.json({ ok: true });
}
