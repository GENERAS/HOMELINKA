import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { districts, listings, provinces, sectors } from "@/db/schema";
import { marketFilter, type BrowsingMode } from "./market";
import { CURATED_PLACES } from "./geography";
import { countPublicListings, findPublicListings, PUBLIC_STATUSES } from "./listing-queries";

function publicJoin(mode: BrowsingMode, base: SQL): SQL {
  return and(base, inArray(listings.status, [...PUBLIC_STATUSES]), marketFilter(mode))!;
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export type ProvinceRow = {
  code: number;
  name: string;
  slug: string | null;
};

export type DistrictRow = {
  code: number;
  name: string;
  slug: string | null;
};

export type SectorRow = {
  code: string;
  name: string;
  slug: string | null;
};

const provinceColumns = {
  code: provinces.code,
  name: provinces.name,
  slug: provinces.slug,
};

const districtColumns = {
  code: districts.code,
  name: districts.name,
  slug: districts.slug,
};

const sectorColumns = {
  code: sectors.code,
  name: sectors.name,
  slug: sectors.slug,
};

export async function getProvinceBySlug(slug: string): Promise<ProvinceRow | null> {
  const [row] = await db
    .select(provinceColumns)
    .from(provinces)
    .where(eq(provinces.slug, slug))
    .limit(1);
  return row ?? null;
}

export async function getDistrictBySlugs(
  provinceSlug: string,
  districtSlug: string,
): Promise<{ province: ProvinceRow; district: DistrictRow } | null> {
  const [row] = await db
    .select({ province: provinceColumns, district: districtColumns })
    .from(districts)
    .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
    .where(
      and(
        eq(provinces.slug, provinceSlug),
        eq(districts.slug, districtSlug),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function getSectorBySlugs(
  provinceSlug: string,
  districtSlug: string,
  sectorSlug: string,
): Promise<{
  province: ProvinceRow;
  district: DistrictRow;
  sector: SectorRow;
} | null> {
  const [row] = await db
    .select({
      province: provinceColumns,
      district: districtColumns,
      sector: sectorColumns,
    })
    .from(sectors)
    .innerJoin(districts, eq(sectors.districtCode, districts.code))
    .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
    .where(
      and(
        eq(provinces.slug, provinceSlug),
        eq(districts.slug, districtSlug),
        eq(sectors.slug, sectorSlug),
      ),
    )
    .limit(1);
  return row ?? null;
}

export type AreaStat = {
  code: number | string;
  name: string;
  slug: string | null;
  listingCount: number;
};

export async function getProvinceStats(mode: BrowsingMode = "long_term"): Promise<AreaStat[]> {
  return db
    .select({
      code: provinces.code,
      name: provinces.name,
      slug: provinces.slug,
      listingCount: sql<number>`count(${listings.id})::int`,
    })
    .from(provinces)
    .leftJoin(
      listings,
      publicJoin(mode, eq(listings.provinceCode, provinces.code)),
    )
    .groupBy(provinces.code, provinces.name, provinces.slug)
    .orderBy(asc(provinces.name));
}

export type DistrictStat = AreaStat & { provinceCode: number };

export async function getAllDistrictStats(mode: BrowsingMode = "long_term"): Promise<DistrictStat[]> {
  return db
    .select({
      provinceCode: districts.provinceCode,
      code: districts.code,
      name: districts.name,
      slug: districts.slug,
      listingCount: sql<number>`count(${listings.id})::int`,
    })
    .from(districts)
    .leftJoin(
      listings,
      publicJoin(mode, eq(listings.districtCode, districts.code)),
    )
    .groupBy(
      districts.provinceCode,
      districts.code,
      districts.name,
      districts.slug,
    )
    .orderBy(asc(districts.name));
}

export async function getDistrictStats(provinceCode: number, mode: BrowsingMode = "long_term"): Promise<AreaStat[]> {
  return db
    .select({
      code: districts.code,
      name: districts.name,
      slug: districts.slug,
      listingCount: sql<number>`count(${listings.id})::int`,
    })
    .from(districts)
    .leftJoin(
      listings,
      publicJoin(mode, eq(listings.districtCode, districts.code)),
    )
    .where(eq(districts.provinceCode, provinceCode))
    .groupBy(districts.code, districts.name, districts.slug)
    .orderBy(asc(districts.name));
}

export type AreaPreview = {
  imageUrl: string | null;
  listingId: string;
  rentRwf: number;
};

export type AreaPreviews = {
  provinces: Record<number, AreaPreview>;
  districts: Record<number, AreaPreview>;
};

export async function getAreaPreviews(limit = 400, mode: BrowsingMode = "long_term"): Promise<AreaPreviews> {
  const rows = await findPublicListings([marketFilter(mode)], limit, [
    sql`${listings.isFeatured} desc`,
    sql`${listings.lastVerifiedAt} desc nulls last`,
    desc(listings.createdAt),
  ]);

  const result: AreaPreviews = { provinces: {}, districts: {} };
  for (const listing of rows) {
    const preview: AreaPreview = {
      imageUrl: listing.media[0]?.secureUrl ?? null,
      listingId: listing.id,
      rentRwf: mode === "short_stay" ? (listing.nightlyRateRwf ?? listing.rentRwf) : listing.rentRwf,
    };
    if (listing.provinceCode != null && !result.provinces[listing.provinceCode]) {
      result.provinces[listing.provinceCode] = preview;
    }
    if (
      listing.districtCode != null &&
      !result.districts[listing.districtCode]
    ) {
      result.districts[listing.districtCode] = preview;
    }
  }

  return result;
}

export async function getSectorStats(districtCode: number, mode: BrowsingMode = "long_term"): Promise<AreaStat[]> {
  return db
    .select({
      code: sectors.code,
      name: sectors.name,
      slug: sectors.slug,
      listingCount: sql<number>`count(${listings.id})::int`,
    })
    .from(sectors)
    .leftJoin(
      listings,
      publicJoin(mode, eq(listings.sectorCode, sectors.code)),
    )
    .where(eq(sectors.districtCode, districtCode))
    .groupBy(sectors.code, sectors.name, sectors.slug)
    .orderBy(asc(sectors.name));
}

export type PopularPlaceStat = {
  name: string;
  kind: "landmark" | "popular_area";
  districtName: string | null;
  listingCount: number;
  curated: boolean;
};

export async function getPopularPlaces(
  mode: BrowsingMode = "long_term",
  limit = 12,
): Promise<PopularPlaceStat[]> {
  const rows = await db
    .select({
      popularArea: listings.popularArea,
      landmark: listings.landmark,
      districtName: listings.districtName,
    })
    .from(listings)
    .where(and(inArray(listings.status, [...PUBLIC_STATUSES]), marketFilter(mode)));

  const counts = new Map<string, { count: number; districtName: string | null }>();
  for (const row of rows) {
    for (const [value, kind] of [
      [row.popularArea, "popular_area"],
      [row.landmark, "landmark"],
    ] as const) {
      const name = value?.trim();
      if (!name || name.length < 2 || name.length > 60) continue;
      const key = `${kind}:${name.toLowerCase()}`;
      const current = counts.get(key);
      counts.set(key, {
        count: (current?.count ?? 0) + 1,
        districtName: current?.districtName ?? row.districtName,
      });
    }
  }

  const derived: PopularPlaceStat[] = [...counts.entries()].map(([key, value]) => {
    const [kind, name] = key.split(":");
    return {
      name,
      kind: kind as "landmark" | "popular_area",
      districtName: value.districtName,
      listingCount: value.count,
      curated: false,
    };
  });

  const curatedNames = new Set(CURATED_PLACES.map((place) => place.name.toLowerCase()));
  const curated: PopularPlaceStat[] = CURATED_PLACES.filter(
    (place) => !counts.has(`${place.kind}:${place.name.toLowerCase()}`),
  ).map((place) => ({
    name: place.name,
    kind: place.kind,
    districtName: place.district,
    listingCount: 0,
    curated: true,
  }));

  return [...derived, ...curated]
    .filter((place) => place.listingCount > 0 || curatedNames.has(place.name.toLowerCase()))
    .sort((a, b) => b.listingCount - a.listingCount || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export async function getAreaListings(options: {
  provinceCode: number;
  districtCode?: number;
  sectorCode?: string;
  limit?: number;
  mode?: BrowsingMode;
}): Promise<{ items: Awaited<ReturnType<typeof findPublicListings>>; total: number }> {
  const filters: SQL[] = [
    marketFilter(options.mode ?? "long_term"),
    eq(listings.provinceCode, options.provinceCode),
  ];
  if (options.districtCode != null) {
    filters.push(eq(listings.districtCode, options.districtCode));
  }
  if (options.sectorCode != null) {
    filters.push(eq(listings.sectorCode, options.sectorCode));
  }

  const [items, total] = await Promise.all([
    findPublicListings(filters, options.limit ?? 24),
    countPublicListings(filters),
  ]);
  return { items, total };
}
