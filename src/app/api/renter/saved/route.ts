import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  listings,
  savedCollections,
  savedProperties,
} from "@/db/schema";
import { ensureSeeker, listingArea } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ownedCollection(phone: string, id: string | null) {
  if (!id) return null;
  if (!UUID_RE.test(id)) return null;
  const row = await db.query.savedCollections.findFirst({
    where: and(
      eq(savedCollections.id, id),
      eq(savedCollections.seekerPhone, phone),
    ),
    columns: { id: true },
  });
  return row?.id ?? null;
}

export async function GET(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ authenticated: false, saved: false }, { status: 401 });
  }

  const url = new URL(req.url);
  const listingId = url.searchParams.get("listingId");
  if (listingId) {
    const row = await db.query.savedProperties.findFirst({
      where: and(
        eq(savedProperties.seekerPhone, phone),
        eq(savedProperties.listingId, listingId),
      ),
      columns: { id: true, note: true, collectionId: true },
    });
    return NextResponse.json({
      authenticated: true,
      saved: Boolean(row),
      id: row?.id ?? null,
      note: row?.note ?? null,
      collectionId: row?.collectionId ?? null,
    });
  }

  const rows = await db
    .select({
      id: savedProperties.id,
      listingId: savedProperties.listingId,
      note: savedProperties.note,
      collectionId: savedProperties.collectionId,
      title: savedProperties.titleSnapshot,
      rentRwf: savedProperties.rentSnapshot,
      area: savedProperties.areaSnapshot,
      image: savedProperties.imageSnapshot,
      savedAt: savedProperties.createdAt,
      currentTitle: listings.title,
      currentRent: listings.rentRwf,
      currentNightlyRate: listings.nightlyRateRwf,
      currentAccommodationMode: listings.accommodationMode,
      currentStatus: listings.status,
      currentVillage: listings.villageName,
      currentSector: listings.sectorName,
      currentDistrict: listings.districtName,
    })
    .from(savedProperties)
    .leftJoin(listings, eq(savedProperties.listingId, listings.id))
    .where(eq(savedProperties.seekerPhone, phone))
    .orderBy(desc(savedProperties.createdAt));

  return NextResponse.json({ authenticated: true, saved: true, items: rows });
}

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: {
    listingId?: string;
    note?: string | null;
    collectionId?: string | null;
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

  await ensureSeeker(phone);

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
    columns: {
      id: true,
      title: true,
      rentRwf: true,
      status: true,
      villageName: true,
      cellName: true,
      sectorName: true,
      districtName: true,
      neighborhood: true,
    },
    with: {
      media: {
        orderBy: (table, { asc }) => [asc(table.sortOrder)],
        columns: { secureUrl: true },
        limit: 1,
      },
    },
  });
  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const collectionId = await ownedCollection(
    phone,
    body.collectionId ? String(body.collectionId) : null,
  );
  const note =
    typeof body.note === "string" ? body.note.trim().slice(0, 2000) : null;

  const saved = await db
    .insert(savedProperties)
    .values({
      seekerPhone: phone,
      listingId,
      collectionId,
      note,
      titleSnapshot: listing.title,
      rentSnapshot: listing.rentRwf,
      areaSnapshot: listingArea(listing),
      imageSnapshot: listing.media[0]?.secureUrl ?? null,
      statusSnapshot: listing.status,
    })
    .onConflictDoUpdate({
      target: [savedProperties.seekerPhone, savedProperties.listingId],
      set: {
        titleSnapshot: listing.title,
        rentSnapshot: listing.rentRwf,
        areaSnapshot: listingArea(listing),
        imageSnapshot: listing.media[0]?.secureUrl ?? null,
        statusSnapshot: listing.status,
        ...(note != null ? { note } : {}),
        ...(body.collectionId !== undefined ? { collectionId } : {}),
        updatedAt: new Date(),
      },
    })
    .returning({ id: savedProperties.id });

  return NextResponse.json({ ok: true, id: saved[0]?.id ?? null });
}

export async function PATCH(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: {
    id?: string;
    listingId?: string;
    note?: string | null;
    collectionId?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const id = body.id ? String(body.id) : "";
  const listingId = body.listingId ? String(body.listingId) : "";
  if (!UUID_RE.test(id) && !UUID_RE.test(listingId)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const note =
    body.note === undefined
      ? undefined
      : typeof body.note === "string"
        ? body.note.trim().slice(0, 2000) || null
        : null;
  const collectionId =
    body.collectionId === undefined
      ? undefined
      : await ownedCollection(
          phone,
          body.collectionId ? String(body.collectionId) : null,
        );

  const updated = await db
    .update(savedProperties)
    .set({
      ...(note !== undefined ? { note } : {}),
      ...(collectionId !== undefined ? { collectionId } : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(savedProperties.seekerPhone, phone),
        UUID_RE.test(id)
          ? eq(savedProperties.id, id)
          : eq(savedProperties.listingId, listingId),
      ),
    )
    .returning({ id: savedProperties.id });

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

  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  const listingId = url.searchParams.get("listingId") ?? "";
  if (!UUID_RE.test(id) && !UUID_RE.test(listingId)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  await db
    .delete(savedProperties)
    .where(
      and(
        eq(savedProperties.seekerPhone, phone),
        UUID_RE.test(id)
          ? eq(savedProperties.id, id)
          : eq(savedProperties.listingId, listingId),
      ),
    );

  return NextResponse.json({ ok: true });
}
