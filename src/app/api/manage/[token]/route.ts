import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listings } from "@/db/schema";
import { LISTING_TTL_HOURS } from "@/lib/constants";

type Ctx = { params: Promise<{ token: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { token } = await ctx.params;

  let body: { action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const action = String(body.action ?? "");
  if (!["confirm", "vacant", "occupied"].includes(action)) {
    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  }

  const listing = await db.query.listings.findFirst({
    where: eq(listings.manageToken, token),
    columns: { id: true, status: true },
  });
  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + LISTING_TTL_HOURS * 60 * 60 * 1000,
  );

  if (action === "occupied") {
    await db
      .update(listings)
      .set({ status: "rented", rentedAt: now })
      .where(eq(listings.id, listing.id));
    return NextResponse.json({ ok: true, status: "rented" });
  }

  await db
    .update(listings)
    .set({
      status: "available",
      lastVerifiedAt: now,
      vacancyReminderAt: null,
      expiresAt,
      ...(action === "vacant" ? { rentedAt: null } : {}),
    })
    .where(eq(listings.id, listing.id));

  return NextResponse.json({
    ok: true,
    status: "available",
    expiresAt: expiresAt.toISOString(),
  });
}
