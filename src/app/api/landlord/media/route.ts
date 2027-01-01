import { eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listingMedia } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { MAX_PROPERTY_PHOTOS } from "@/lib/landlord";
import { authorizeListingAction } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }

  let body: { listingId?: string; mediaIds?: unknown; coverId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const listingId = String(body.listingId ?? "");
  if (!listingId || !Array.isArray(body.mediaIds)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const ids = body.mediaIds.map((item) => String(item ?? ""));
  if (
    ids.length === 0 ||
    ids.length > MAX_PROPERTY_PHOTOS ||
    new Set(ids).size !== ids.length
  ) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  if (body.coverId && !ids.includes(body.coverId)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const orderedIds = body.coverId
    ? [body.coverId, ...ids.filter((id) => id !== body.coverId)]
    : ids;

  const auth = await authorizeListingAction(phone, listingId, "photos.manage");
  if (!auth.allowed || !auth.listing) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const existing = await db
    .select({ id: listingMedia.id })
    .from(listingMedia)
    .where(eq(listingMedia.listingId, listingId));
  const existingIds = new Set(existing.map((item) => item.id));
  if (
    existingIds.size !== orderedIds.length ||
    orderedIds.some((id) => !existingIds.has(id))
  ) {
    return NextResponse.json({ error: "invalid_media_ids" }, { status: 400 });
  }

  await Promise.all(
    orderedIds.map((id, index) =>
      db
        .update(listingMedia)
        .set({ sortOrder: index })
        .where(inArray(listingMedia.id, [id])),
    ),
  );

  await writeAudit({
    actor: `landlord:${phone}`,
    action: "landlord.media_reordered",
    entityType: "listing",
    entityId: listingId,
    metadata: { coverId: orderedIds[0], count: orderedIds.length },
  });

  return NextResponse.json({ ok: true, coverId: orderedIds[0] });
}
