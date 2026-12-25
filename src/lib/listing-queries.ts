import { and, asc, desc, eq, inArray, ne, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { listingMedia, listings } from "@/db/schema";
import type { BrowsingMode } from "@/lib/short-stay";

export const PUBLIC_STATUSES = ["available"] as const;
export const LONG_TERM_PUBLIC_FILTER = ne(listings.accommodationMode, "short_stay");
export const SHORT_STAY_PUBLIC_FILTER = ne(listings.accommodationMode, "long_term");

export async function findPublicListings(
  filters: SQL[] = [],
  limit?: number,
  orderBy: SQL[] = [
    sql`${listings.lastVerifiedAt} desc nulls last`,
    desc(listings.createdAt),
  ],
) {
  return db.query.listings.findMany({
    where: and(inArray(listings.status, PUBLIC_STATUSES), ...filters),
    orderBy,
    limit,
    columns: {
      landlordPhone: false,
      hiddenDirections: false,
    },
    with: {
      media: {
        orderBy: [asc(listingMedia.sortOrder)],
        columns: { id: true, secureUrl: true },
      },
    },
  });
}

export async function countPublicListings(filters: SQL[] = []) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(listings)
    .where(and(inArray(listings.status, PUBLIC_STATUSES), ...filters));
  return row?.n ?? 0;
}

export async function getPropertyTypeCounts(mode: BrowsingMode = "long_term") {
  return db
    .select({
      propertyType: listings.propertyType,
      listingCount: sql<number>`count(*)::int`,
    })
    .from(listings)
    .where(and(eq(listings.status, "available"), mode === "short_stay" ? SHORT_STAY_PUBLIC_FILTER : LONG_TERM_PUBLIC_FILTER))
    .groupBy(listings.propertyType);
}
