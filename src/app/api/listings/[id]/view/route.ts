import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listings, renterListingViews } from "@/db/schema";
import { listingArea } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  const [listing, phone] = await Promise.all([
    db.query.listings.findFirst({
      where: eq(listings.id, id),
      columns: {
        id: true,
        title: true,
        rentRwf: true,
        villageName: true,
        cellName: true,
        sectorName: true,
        districtName: true,
        neighborhood: true,
      },
      with: {
        media: { columns: { secureUrl: true }, limit: 1 },
      },
    }),
    getSeekerPhone(),
  ]);

  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  await db
    .update(listings)
    .set({ viewCount: sql`${listings.viewCount} + 1` })
    .where(eq(listings.id, id));

  if (phone) {
    const snapshot = {
      seekerPhone: phone,
      listingId: id,
      titleSnapshot: listing.title,
      rentSnapshot: listing.rentRwf,
      areaSnapshot: listingArea(listing),
      imageSnapshot: listing.media[0]?.secureUrl ?? null,
    };
    await db
      .insert(renterListingViews)
      .values(snapshot)
      .onConflictDoUpdate({
        target: [
          renterListingViews.seekerPhone,
          renterListingViews.listingId,
        ],
        set: {
          titleSnapshot: snapshot.titleSnapshot,
          rentSnapshot: snapshot.rentSnapshot,
          areaSnapshot: snapshot.areaSnapshot,
          imageSnapshot: snapshot.imageSnapshot,
          viewCount: sql`${renterListingViews.viewCount} + 1`,
          viewedAt: new Date(),
        },
      });
  }

  return NextResponse.json({ ok: true });
}
