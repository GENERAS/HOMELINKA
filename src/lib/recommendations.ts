import { and, asc, desc, eq, gte, inArray, isNotNull, lte, ne, sql } from "drizzle-orm";

import { db } from "@/db";
import { listingMedia, listings } from "@/db/schema";
import { marketFilter, priceColumn, type BrowsingMode } from "./market";
import { findPublicListings } from "./listing-queries";
import { RWANDA_BOUNDS, isValidRwandaCoordinates } from "./geo";

type ListingLocation = {
  id: string;
  provinceCode: number | null;
  districtCode: number | null;
  sectorCode: string | null;
  cellCode: number | null;
  villageCode: number | null;
  rentRwf: number;
};

export async function getNearbyListings(
  base: ListingLocation,
  limit = 4,
  mode: BrowsingMode = "long_term",
) {
  const specificity = sql`case
    when ${listings.villageCode} is not null and ${listings.villageCode} = ${base.villageCode} then 5
    when ${listings.cellCode} is not null and ${listings.cellCode} = ${base.cellCode} then 4
    when ${listings.sectorCode} is not null and ${listings.sectorCode} = ${base.sectorCode} then 3
    when ${listings.districtCode} is not null and ${listings.districtCode} = ${base.districtCode} then 2
    when ${listings.provinceCode} is not null and ${listings.provinceCode} = ${base.provinceCode} then 1
    else 0
  end`;

  const price = priceColumn(mode);
  const rentDifference = sql`abs(${price} - ${base.rentRwf})`;

  return db.query.listings.findMany({
    where: and(
      inArray(listings.status, ["available"]),
      marketFilter(mode),
      ne(listings.id, base.id),
      base.provinceCode != null
        ? eq(listings.provinceCode, base.provinceCode)
        : undefined,
    ),
    orderBy: [
      desc(specificity),
      asc(rentDifference),
      sql`${listings.lastVerifiedAt} desc nulls last`,
    ],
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

export function distanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

type PublicListing = Awaited<ReturnType<typeof findPublicListings>>[number];

function recommendationScore(
  listing: PublicListing,
  km: number,
): number {
  let score = Math.max(0, 100 - km * 4);
  const verified = listing.lastVerifiedAt
    ? Date.now() - new Date(listing.lastVerifiedAt).getTime()
    : Number.POSITIVE_INFINITY;
  if (verified <= 7 * 86_400_000) score += 20;
  else if (verified <= 30 * 86_400_000) score += 10;
  if (listing.propertyVerifiedAt) score += 20;
  if (listing.identityVerifiedAt) score += 10;
  if (listing.landlordVerifiedAt) score += 5;
  if (listing.media.length > 0) score += 8;
  if (listing.publicDescription) score += 4;
  if (listing.hasWater || listing.hasElectricity) score += 3;
  return score;
}

export async function getRecommendedNearby(
  lat: number,
  lng: number,
  limit = 6,
  mode: BrowsingMode = "long_term",
): Promise<{ items: (PublicListing & { distanceKm: number })[]; radiusKm: number | null }> {
  if (!isValidRwandaCoordinates(lat, lng)) {
    return { items: [], radiusKm: null };
  }

  const candidates = await findPublicListings(
    [
      marketFilter(mode),
      isNotNull(listings.latitude),
      isNotNull(listings.longitude),
      gte(listings.latitude, RWANDA_BOUNDS.minLatitude),
      lte(listings.latitude, RWANDA_BOUNDS.maxLatitude),
      gte(listings.longitude, RWANDA_BOUNDS.minLongitude),
      lte(listings.longitude, RWANDA_BOUNDS.maxLongitude),
      sql`abs(${listings.latitude} - ${lat}) <= 0.5`,
      sql`abs(${listings.longitude} - ${lng}) <= 0.5`,
    ],
    120,
  );

  const withDistance = candidates
    .map((listing) => ({
      ...listing,
      distanceKm: distanceKm(
        lat,
        lng,
        listing.latitude as number,
        listing.longitude as number,
      ),
    }))
    .sort(
      (a, b) =>
        recommendationScore(b, b.distanceKm) -
        recommendationScore(a, a.distanceKm),
    );

  for (const radiusKm of [5, 15, 30]) {
    const within = withDistance.filter((item) => item.distanceKm <= radiusKm);
    if (within.length >= Math.min(3, limit)) {
      return { items: within.slice(0, limit), radiusKm };
    }
  }

  if (withDistance.length > 0) {
    return {
      items: withDistance.slice(0, limit),
      radiusKm: Math.ceil(withDistance[Math.min(limit, withDistance.length) - 1].distanceKm),
    };
  }
  return { items: [], radiusKm: null };
}
