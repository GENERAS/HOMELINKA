import {
  asc,
  desc,
  eq,
  gte,
  ilike,
  isNotNull,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { listings } from "@/db/schema";
import {
  AMENITIES,
  PROPERTY_TYPES,
  type SortOption,
} from "@/lib/listings";
import { bandsForMode, bandForMode, marketFilter, priceColumn, type BrowsingMode } from "@/lib/market";
import { relevanceOrder } from "@/lib/search-relevance";

export type RenterSearchFilters = {
  q?: string;
  province?: number;
  district?: number;
  sector?: string;
  cell?: number;
  village?: number;
  type?: string;
  band?: ReturnType<typeof bandsForMode>[number];
  min?: number;
  max?: number;
  bedrooms?: number;
  bathrooms?: number;
  furnished: boolean;
  unfurnished: boolean;
  verified: boolean;
  amenities: string[];
  sort: SortOption;
  featured: boolean;
  mode: BrowsingMode;
};

export type RenterSearchParams = Record<string, string | string[] | undefined>;

export function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function code(value: string | undefined): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : undefined;
}

function positiveInt(value: string | undefined): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 20
    ? parsed
    : undefined;
}

export function parseRenterFilters(
  params: RenterSearchParams,
  mode: BrowsingMode = "long_term",
): RenterSearchFilters {
  const amenityValues = new Set<string>(AMENITIES.map((a) => a.value));
  const types = new Set<string>(PROPERTY_TYPES.map((t) => t.value));
  const minRaw = Number(firstParam(params.min));
  const maxRaw = Number(firstParam(params.max));
  const type = firstParam(params.type);
  const sortRaw = firstParam(params.sort);
  const sortValues = new Set<SortOption>([
    "recommended",
    "nearest",
    "price-asc",
    "price-desc",
    "newest",
    "confirmed",
  ]);
  const sort = sortValues.has(sortRaw as SortOption)
    ? (sortRaw as SortOption)
    : "recommended";

  return {
    q: firstParam(params.q)?.trim().slice(0, 80) || undefined,
    province: code(firstParam(params.province)),
    district: code(firstParam(params.district)),
    sector: firstParam(params.sector) || undefined,
    cell: code(firstParam(params.cell)),
    village: code(firstParam(params.village)),
    type: type && types.has(type) ? type : undefined,
    band: bandForMode(mode, firstParam(params.rent)),
    min:
      Number.isFinite(minRaw) && minRaw >= 0 && minRaw <= 5_000_000
        ? Math.round(minRaw)
        : undefined,
    max:
      Number.isFinite(maxRaw) && maxRaw >= 0 && maxRaw <= 5_000_000
        ? Math.round(maxRaw)
        : undefined,
    bedrooms: positiveInt(firstParam(params.bedrooms)),
    bathrooms: positiveInt(firstParam(params.bathrooms)),
    furnished: firstParam(params.furnished) === "1",
    unfurnished: firstParam(params.unfurnished) === "1",
    verified: firstParam(params.verified) === "1",
    amenities: (firstParam(params.amenities) ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter((value) => amenityValues.has(value)),
    sort,
    featured: firstParam(params.featured) === "1" || firstParam(params.featured) === "on",
    mode,
  };
}

const AMENITY_COLUMNS: Record<string, SQL> = {
  water: eq(listings.hasWater, true),
  electricity: eq(listings.hasElectricity, true),
  private_bathroom: eq(listings.privateBathroom, true),
  private_toilet: eq(listings.privateToilet, true),
  kitchen: eq(listings.hasKitchen, true),
  parking: eq(listings.hasParking, true),
  fenced: eq(listings.fencedCompound, true),
  furnished: eq(listings.furnished, true),
  tiled: eq(listings.tiledFloor, true),
};

export function buildRenterConditions(filters: RenterSearchFilters): SQL[] {
  const price = priceColumn(filters.mode);
  const conditions: SQL[] = [marketFilter(filters.mode)];
  if (filters.province != null) {
    conditions.push(eq(listings.provinceCode, filters.province));
  }
  if (filters.district != null) {
    conditions.push(eq(listings.districtCode, filters.district));
  }
  if (filters.sector) conditions.push(eq(listings.sectorCode, filters.sector));
  if (filters.cell != null) conditions.push(eq(listings.cellCode, filters.cell));
  if (filters.village != null) {
    conditions.push(eq(listings.villageCode, filters.village));
  }
  if (filters.type) conditions.push(eq(listings.propertyType, filters.type));
  if (filters.band) {
    conditions.push(gte(price, filters.band.min));
    if (filters.band.max != null) {
      conditions.push(lte(price, filters.band.max));
    }
  }
  if (filters.min != null) conditions.push(gte(price, filters.min));
  if (filters.max != null) conditions.push(lte(price, filters.max));
  if (filters.bedrooms != null) {
    conditions.push(gte(listings.bedrooms, filters.bedrooms));
  }
  if (filters.bathrooms != null) {
    conditions.push(gte(listings.bathrooms, filters.bathrooms));
  }
  if (filters.furnished) conditions.push(eq(listings.furnished, true));
  if (filters.unfurnished) conditions.push(eq(listings.furnished, false));
  if (filters.verified) {
    conditions.push(
      or(
        isNotNull(listings.propertyVerifiedAt),
        isNotNull(listings.identityVerifiedAt),
      ) as SQL,
    );
  }
  for (const amenity of filters.amenities) {
    const condition = AMENITY_COLUMNS[amenity];
    if (condition) conditions.push(condition);
  }
  if (filters.featured) conditions.push(eq(listings.isFeatured, true));
  if (filters.q) {
    const term = `%${filters.q}%`;
    conditions.push(
      or(
        ilike(listings.title, term),
        ilike(listings.neighborhood, term),
        ilike(listings.commonArea, term),
        ilike(listings.landmark, term),
        ilike(listings.popularArea, term),
        ilike(listings.sectorName, term),
        ilike(listings.cellName, term),
        ilike(listings.villageName, term),
        ilike(listings.districtName, term),
        ilike(listings.publicDescription, term),
      ) as SQL,
    );
  }
  return conditions;
}

export function orderRenterListings(filters: RenterSearchFilters): SQL[] {
  switch (filters.sort) {
    case "price-asc":
      return [asc(priceColumn(filters.mode)), desc(listings.createdAt)];
    case "price-desc":
      return [desc(priceColumn(filters.mode)), desc(listings.createdAt)];
    case "newest":
      return [desc(listings.createdAt)];
    case "confirmed":
      return [
        sql`${listings.lastVerifiedAt} desc nulls last`,
        desc(listings.createdAt),
      ];
    default:
      return filters.q
        ? relevanceOrder(filters.q)
        : [
            desc(listings.isFeatured),
            sql`${listings.lastVerifiedAt} desc nulls last`,
            desc(listings.createdAt),
          ];
  }
}

export function searchFiltersToRecord(
  filters: RenterSearchFilters,
): Record<string, string> {
  const record: Record<string, string> = {};
  if (filters.q) record.q = filters.q;
  if (filters.province != null) record.province = String(filters.province);
  if (filters.district != null) record.district = String(filters.district);
  if (filters.sector) record.sector = filters.sector;
  if (filters.cell != null) record.cell = String(filters.cell);
  if (filters.village != null) record.village = String(filters.village);
  if (filters.type) record.type = filters.type;
  if (filters.band) record.rent = filters.band.value;
  if (filters.min != null) record.min = String(filters.min);
  if (filters.max != null) record.max = String(filters.max);
  if (filters.bedrooms != null) record.bedrooms = String(filters.bedrooms);
  if (filters.bathrooms != null) record.bathrooms = String(filters.bathrooms);
  if (filters.furnished) record.furnished = "1";
  if (filters.unfurnished) record.unfurnished = "1";
  if (filters.verified) record.verified = "1";
  if (filters.amenities.length > 0) {
    record.amenities = filters.amenities.join(",");
  }
  if (filters.sort !== "recommended") record.sort = filters.sort;
  if (filters.featured) record.featured = "1";
  if (filters.mode === "short_stay") record.mode = "short_stay";
  return record;
}
