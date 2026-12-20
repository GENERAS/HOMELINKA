import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { listingMedia, listings } from "@/db/schema";

export const PUBLIC_STATUSES = ["available"] as const;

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

export async function getPropertyTypeCounts() {
  return db
    .select({
      propertyType: listings.propertyType,
      listingCount: sql<number>`count(*)::int`,
    })
    .from(listings)
    .where(eq(listings.status, "available"))
    .groupBy(listings.propertyType);
}
