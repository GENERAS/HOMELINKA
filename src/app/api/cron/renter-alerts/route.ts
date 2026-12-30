import { and, desc, eq, gte, isNull, lt, or } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listings, notifications, savedSearches } from "@/db/schema";
import {
  buildRenterConditions,
  parseRenterFilters,
} from "@/lib/renter-search";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  const provided = bearer || req.headers.get("x-cron-secret") || "";
  return provided === secret;
}

export async function runRenterAlerts() {
  const now = new Date();
  const cutoff = new Date(now.getTime() - 20 * 60 * 60 * 1000);

  const due = await db.query.savedSearches.findMany({
    where: and(
      eq(savedSearches.alertsEnabled, true),
      or(
        isNull(savedSearches.lastNotifiedAt),
        lt(savedSearches.lastNotifiedAt, cutoff),
      ),
    ),
    limit: 200,
  });

  let notified = 0;
  for (const search of due) {
    let filters: Record<string, unknown>;
    try {
      filters = JSON.parse(search.filters) as Record<string, unknown>;
    } catch {
      continue;
    }
    const parsed = parseRenterFilters(
      Object.fromEntries(
        Object.entries(filters).map(([key, value]) => [key, String(value)]),
      ),
    );
    const since = search.lastNotifiedAt ?? search.createdAt;
    const matches = await db
      .select({
        id: listings.id,
        title: listings.title,
        rentRwf: listings.rentRwf,
      })
      .from(listings)
      .where(
        and(
          eq(listings.status, "available"),
          gte(listings.createdAt, since),
          ...buildRenterConditions(parsed),
        ),
      )
      .orderBy(desc(listings.createdAt))
      .limit(3);

    if (matches.length > 0) {
      await db.insert(notifications).values(
        matches.map((listing) => ({
          phoneNumber: search.seekerPhone,
          type: "saved_search_match",
          title: `New match for ${search.name}`,
          body: `${listing.title} Â· ${listing.rentRwf.toLocaleString("en-RW")} RWF`,
          listingId: listing.id,
          href: `/listings/${listing.id}`,
        })),
      );
      notified += matches.length;
    }

    await db
      .update(savedSearches)
      .set({ lastNotifiedAt: now })
      .where(eq(savedSearches.id, search.id));
  }

  return NextResponse.json({ ok: true, searches: due.length, notified });
}

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return runRenterAlerts();
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return runRenterAlerts();
}

