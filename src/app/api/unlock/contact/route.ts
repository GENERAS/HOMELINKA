import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listings, unlocks, users } from "@/db/schema";
import { getSeekerSession } from "@/lib/seeker-session";
import { isRwandanPhone } from "@/lib/phone";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const listingId = url.searchParams.get("listingId") ?? "";

  if (!listingId) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const session = await getSeekerSession();
  let phone = session?.channel === "phone" ? session.value : null;
  if (!phone && session?.channel === "email") {
    const user = await db.query.users.findFirst({ where: eq(users.email, session.value), columns: { phoneNumber: true } });
    if (user?.phoneNumber && isRwandanPhone(user.phoneNumber)) phone = user.phoneNumber;
  }
  if (!phone) {
    return NextResponse.json({ error: "needs_session" }, { status: 401 });
  }

  const unlock = await db.query.unlocks.findFirst({
    where: and(
      eq(unlocks.seekerPhone, phone),
      eq(unlocks.listingId, listingId),
      eq(unlocks.status, "completed"),
    ),
    columns: { id: true },
  });

  if (!unlock) {
    return NextResponse.json({ error: "locked" }, { status: 403 });
  }

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
    columns: {
      landlordName: true,
      landlordPhone: true,
      hiddenDirections: true,
    },
  });

  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({
    landlordName: listing.landlordName,
    landlordPhone: listing.landlordPhone,
    directions: listing.hiddenDirections,
  });
}
