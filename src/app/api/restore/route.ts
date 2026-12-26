import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listings, seekers, unlocks } from "@/db/schema";
import { getSeekerSession } from "@/lib/seeker-session";

export async function GET() {
  const session = await getSeekerSession();
  const phone = session?.channel === "phone" ? session.value : null;

  if (!phone) {
    return NextResponse.json({ requiresVerification: true });
  }

  const [seeker, items] = await Promise.all([
    db.query.seekers.findFirst({
      where: eq(seekers.phoneNumber, phone),
      columns: { freeUnlockCredits: true, isBlocked: true },
    }),
    db
      .select({
        unlockId: unlocks.id,
        listingId: listings.id,
        title: listings.title,
        neighborhood: listings.neighborhood,
        landlordName: listings.landlordName,
        landlordPhone: listings.landlordPhone,
        directions: listings.hiddenDirections,
        unlockedAt: unlocks.createdAt,
      })
      .from(unlocks)
      .innerJoin(listings, eq(unlocks.listingId, listings.id))
      .where(
        and(
          eq(unlocks.seekerPhone, phone),
          eq(unlocks.status, "completed"),
        ),
      )
      .orderBy(desc(unlocks.createdAt)),
  ]);

  return NextResponse.json({
    phone,
    freeCredits: seeker?.freeUnlockCredits ?? 0,
    blocked: seeker?.isBlocked ?? false,
    items,
  });
}
