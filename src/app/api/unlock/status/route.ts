import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { seekers, unlocks, users } from "@/db/schema";
import { paymentMode } from "@/lib/payments";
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
    return NextResponse.json({
      unlocked: false,
      freeCredits: 0,
      needsSession: true,
    });
  }

  const [latest, seeker] = await Promise.all([
    db.query.unlocks.findFirst({
      where: and(
        eq(unlocks.seekerPhone, phone),
        eq(unlocks.listingId, listingId),
      ),
      columns: {
        id: true,
        status: true,
        gatewayReference: true,
        failureReason: true,
        createdAt: true,
      },
      orderBy: (table, { desc }) => [desc(table.createdAt)],
    }),
    db.query.seekers.findFirst({
      where: eq(seekers.phoneNumber, phone),
      columns: { freeUnlockCredits: true },
    }),
  ]);

  return NextResponse.json({
    unlocked: latest?.status === "completed",
    paymentStatus: latest?.status ?? null,
    reference: latest?.gatewayReference ?? null,
    failureReason: latest?.failureReason ?? null,
    freeCredits: seeker?.freeUnlockCredits ?? 0,
    mock: paymentMode() === "mock",
  });
}
