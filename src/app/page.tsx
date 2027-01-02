import { asc, desc, eq, gte, ilike, isNotNull, lte, or, sql, type SQL } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";

import { AreaAlertForm } from "@/components/area-alert-form";
import { HomeSearch } from "@/components/home-search";
import { MarketSwitcher } from "@/components/market-switcher";
import { HomeSections } from "@/components/home-sections";
import { ListingCard } from "@/components/listing-card";
import { PropertyGrid } from "@/components/property-grid";
import { PropertyViewToggle, type PropertyView } from "@/components/property-view-toggle";
import { SearchTracker } from "@/components/search-tracker";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { listings } from "@/db/schema";
import { findPublicListings } from "@/lib/listing-queries";
import { AMENITIES, SORT_OPTIONS, type SortOption } from "@/lib/listings";
import { bandForMode, getBrowsingMode, marketFilter, priceColumn, type BrowsingMode } from "@/lib/market";
import { browsingLabel } from "@/lib/short-stay";
import { RWANDA_BOUNDS, isValidRwandaCoordinates } from "@/lib/geo";
import { distanceKm } from "@/lib/recommendations";
import { relevanceOrder } from "@/lib/search-relevance";

import { Filters } from "./filters";

type SearchParams = Record<string, string | string[] | undefined>;

type ParsedFilters = {
  province?: number;
  district?: number;
  sector?: string;
  cell?: number;
  village?: number;
  type?: string;
  band?: { value: string; label: string; min: number; max: number | null };
  min?: number;
  max?: number;
  amenities: string[];
  sort: SortOption;
  q?: string;
  landmark?: string;
  locality?: string;
  lat?: number;
  lng?: number;
  bedrooms?: number;
  bathrooms?: number;
  furnished?: boolean;
  verified?: boolean;
  featured: boolean;
  view: PropertyView;
  mode: BrowsingMode;
};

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

type Levels = { district: boolean; sector: boolean; cell: boolean; village: boolean };
const WIDER: Record<string, string> = { village: "cell", cell: "sector", sector: "district", district: "province" };

function first(param: string | string[] | undefined): string | undefined {
  return Array.isArray(param) ? param[0] : param;
}
function toCode(value: string | undefined): number {
  return value ? Number(value) : Number.NaN;
}
function parseFilters(params: SearchParams, mode: BrowsingMode): ParsedFilters {
  const province = toCode(first(params.province));
  const district = toCode(first(params.district));
  const cell = toCode(first(params.cell));
  const village = toCode(first(params.village));
  const lat = Number(first(params.lat));
  const lng = Number(first(params.lng));
  const q = first(params.q)?.trim().slice(0, 80);
  const minRaw = Number(first(params.min));
  const maxRaw = Number(first(params.max));
  const bedrooms = Number(first(params.bedrooms));
  const bathrooms = Number(first(params.bathrooms));
  const amenityValues = new Set<string>(AMENITIES.map((a) => a.value));
  const amenities = (first(params.amenities) ?? "").split(",").map((value) => value.trim()).filter((value) => amenityValues.has(value));
  const sort = SORT_OPTIONS.find((option) => option.value === first(params.sort))?.value ?? "recommended";
  const furnishedParam = first(params.furnished);
  const unfurnishedParam = first(params.unfurnished);
  const furnished = furnishedParam === "on" || furnishedParam === "1" ? true : unfurnishedParam === "on" || unfurnishedParam === "1" ? false : undefined;
  const verifiedParam = first(params.verified);
  return {
    province: Number.isInteger(province) ? province : undefined,
    district: Number.isInteger(district) ? district : undefined,
    sector: first(params.sector) || undefined,
    cell: Number.isInteger(cell) ? cell : undefined,
    village: Number.isInteger(village) ? village : undefined,
    type: first(params.type) || undefined,
    band: bandForMode(mode, first(params.rent)),
    min: Number.isFinite(minRaw) && minRaw >= 0 && minRaw <= 5_000_000 ? Math.round(minRaw) : undefined,
    max: Number.isFinite(maxRaw) && maxRaw >= 0 && maxRaw <= 5_000_000 ? Math.round(maxRaw) : undefined,
    amenities,
    sort,
    q: q || undefined,
    landmark: first(params.landmark)?.trim().slice(0, 100) || undefined,
    locality: first(params.locality)?.slice(0, 100) || undefined,
    lat: isValidRwandaCoordinates(lat, lng) ? lat : undefined,
    lng: isValidRwandaCoordinates(lat, lng) ? lng : undefined,
    bedrooms: Number.isInteger(bedrooms) && bedrooms >= 0 ? bedrooms : undefined,
    bathrooms: Number.isInteger(bathrooms) && bathrooms >= 0 ? bathrooms : undefined,
    furnished,
    verified: verifiedParam === "on" || verifiedParam === "1" ? true : undefined,
    featured: first(params.featured) === "1" || first(params.featured) === "on",
    view: first(params.view) === "list" ? "list" : "grid",
    mode,
  };
}

function buildConditions(filters: ParsedFilters, levels: Levels): SQL[] {
  const conditions: SQL[] = [marketFilter(filters.mode)];
  const price = priceColumn(filters.mode);
  if (filters.province != null) conditions.push(eq(listings.provinceCode, filters.province));
  if (filters.district != null && levels.district) conditions.push(eq(listings.districtCode, filters.district));
  if (filters.sector && levels.sector) conditions.push(eq(listings.sectorCode, filters.sector));
  if (filters.cell != null && levels.cell) conditions.push(eq(listings.cellCode, filters.cell));
  if (filters.village != null && levels.village) conditions.push(eq(listings.villageCode, filters.village));
  if (filters.type) conditions.push(eq(listings.propertyType, filters.type));
  if (filters.band) {
    conditions.push(gte(price, filters.band.min));
    if (filters.band.max != null) conditions.push(lte(price, filters.band.max));
  }
  if (filters.min != null) conditions.push(gte(price, filters.min));
  if (filters.max != null) conditions.push(lte(price, filters.max));
  if (filters.bedrooms != null) conditions.push(gte(listings.bedrooms, filters.bedrooms));
  if (filters.bathrooms != null) conditions.push(gte(listings.bathrooms, filters.bathrooms));
  if (filters.furnished != null) conditions.push(eq(listings.furnished, filters.furnished));
  if (filters.verified) conditions.push(isNotNull(listings.lastVerifiedAt));
  if (filters.featured) conditions.push(eq(listings.isFeatured, true));
  for (const amenity of filters.amenities) {
    const condition = AMENITY_COLUMNS[amenity];
    if (condition) conditions.push(condition);
  }
  if (filters.landmark) {
    conditions.push(ilike(listings.landmark, `%${filters.landmark}%`));
  }
  if (filters.q) {
    const term = `%${filters.q}%`;
    conditions.push(or(ilike(listings.title, term), ilike(listings.neighborhood, term), ilike(listings.commonArea, term), ilike(listings.landmark, term), ilike(listings.popularArea, term), ilike(listings.sectorName, term), ilike(listings.cellName, term), ilike(listings.villageName, term), ilike(listings.districtName, term), ilike(listings.publicDescription, term))!);
  }
  return conditions;
}

function orderFor(filters: ParsedFilters, distance?: SQL<number>): SQL[] {
  switch (filters.sort) {
    case "nearest":
      return distance ? [distance] : [sql`${listings.lastVerifiedAt} desc nulls last`, desc(listings.createdAt)];
    case "price-asc":
      return [asc(priceColumn(filters.mode)), desc(listings.createdAt)];
    case "price-desc":
      return [desc(priceColumn(filters.mode)), desc(listings.createdAt)];
    case "newest":
      return [desc(listings.createdAt)];
    case "confirmed":
      return [sql`${listings.lastVerifiedAt} desc nulls last`, desc(listings.createdAt)];
    default:
      return filters.q
        ? relevanceOrder(filters.q)
        : [desc(listings.isFeatured), sql`${listings.lastVerifiedAt} desc nulls last`, desc(listings.createdAt)];
  }
}
function haversine(lat: number, lng: number): SQL<number> {
  return sql<number>`(6371 * acos(least(1, greatest(-1, sin(radians(${lat})) * sin(radians(${listings.latitude})) + cos(radians(${lat})) * cos(radians(${listings.latitude})) * cos(radians(${listings.longitude} - ${lng}))))))`;
}

async function getListings(params: SearchParams, mode: BrowsingMode) {
  const filters = parseFilters(params, mode);
  const levels: Levels = { district: true, sector: true, cell: true, village: true };
  const near = filters.lat != null && filters.lng != null;
  if (near) {
    const lat = filters.lat as number;
    const lng = filters.lng as number;
    const distance = haversine(lat, lng);
    for (const radius of [5, 15, 30]) {
      const nearResults = await findPublicListings([
        ...buildConditions(filters, levels),
        isNotNull(listings.latitude),
        isNotNull(listings.longitude),
        gte(listings.latitude, RWANDA_BOUNDS.minLatitude),
        lte(listings.latitude, RWANDA_BOUNDS.maxLatitude),
        gte(listings.longitude, RWANDA_BOUNDS.minLongitude),
        lte(listings.longitude, RWANDA_BOUNDS.maxLongitude),
        sql`abs(${listings.latitude} - ${lat}) <= 0.5`,
        sql`abs(${listings.longitude} - ${lng}) <= 0.5`,
        sql`${distance} <= ${radius}`,
      ], undefined, orderFor(filters, distance));
      if (nearResults.length > 0) return { results: nearResults, fallback: null as string | null, radiusUsed: radius as number | null, near };
    }
  }

  let results = await findPublicListings(buildConditions(filters, levels), undefined, orderFor(filters));
  let fallback: string | null = null;
  if (results.length === 0 && filters.village != null) { levels.village = false; results = await findPublicListings(buildConditions(filters, levels), undefined, orderFor(filters)); fallback = "village"; }
  if (results.length === 0 && filters.cell != null) { levels.cell = false; results = await findPublicListings(buildConditions(filters, levels), undefined, orderFor(filters)); fallback = "cell"; }
  if (results.length === 0 && filters.sector) { levels.sector = false; results = await findPublicListings(buildConditions(filters, levels), undefined, orderFor(filters)); fallback = "sector"; }
  if (results.length === 0 && filters.district != null) { levels.district = false; results = await findPublicListings(buildConditions(filters, levels), undefined, orderFor(filters)); fallback = "district"; }
  return { results, fallback, radiusUsed: null as number | null, near };
}

async function ListingFeed({ params, mode }: { params: SearchParams; mode: BrowsingMode }) {
  const filters = parseFilters(params, mode);
  const { results, fallback, radiusUsed, near } = await getListings(params, mode);
  const hasArea = filters.province != null && filters.district != null;
  const withDistance = results.map((listing) =>
    near && filters.lat != null && filters.lng != null && listing.latitude != null && listing.longitude != null
      ? { ...listing, distanceKm: distanceKm(filters.lat, filters.lng, listing.latitude, listing.longitude) }
      : listing,
  );
  const alertArea = hasArea ? { provinceCode: filters.province as number, districtCode: filters.district as number, sectorCode: filters.sector, cellCode: filters.cell, villageCode: filters.village } : null;
  const tracker = <SearchTracker filters={{ q: filters.q ?? "", landmark: filters.landmark ?? "", province: filters.province ?? null, district: filters.district ?? null, sector: filters.sector ?? null, cell: filters.cell ?? null, village: filters.village ?? null, propertyType: filters.type ?? null, minRent: filters.min ?? null, maxRent: filters.max ?? null }} resultCount={results.length} />;

  if (results.length === 0) {
    return (
      <div className="space-y-3">
        {tracker}
        <div className="flex justify-end"><PropertyViewToggle view={filters.view} featured={filters.featured} /></div>
        {alertArea ? <AreaAlertForm area={alertArea} label="this area" /> : (
          <div className="rounded-2xl border border-dashed border-border-strong p-8 text-center">
            <h1 className="text-xl font-bold text-ink">No {browsingLabel(mode).toLowerCase()} found</h1>
            <p className="mt-1 text-sm text-muted">{filters.q ? `No places match "${filters.q}". Try a different area or landmark.` : "No places match these filters yet. Try another district, sector or price range."}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Clear filters</Link>
              <Link href="/areas" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">Browse areas</Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tracker}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{filters.featured ? `Featured ${browsingLabel(mode).toLowerCase()}` : near ? `Recommended ${browsingLabel(mode).toLowerCase()} near you` : `Available ${browsingLabel(mode).toLowerCase()}`}</h1>
          <p className="text-xs text-muted">{withDistance.length} {withDistance.length === 1 ? "listing" : "listings"}</p>
        </div>
        <PropertyViewToggle view={filters.view} featured={filters.featured} />
      </div>
      {near && radiusUsed != null && <div className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700">{filters.locality ? `Near ${filters.locality} - within ${radiusUsed} km` : `Within ${radiusUsed} km of your location`}. Distances are approximate.</div>}
      {near && radiusUsed == null && <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">No rooms with reliable coordinates within 30 km. Showing results from the wider area below.</div>}
      {fallback && <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">No exact matches in this {fallback}. Showing rooms in the wider {WIDER[fallback]}.</div>}
      <PropertyGrid view={filters.view}>
        {withDistance.map((listing, index) => <ListingCard key={listing.id} listing={listing} mode={mode} priority={index < 3} layout={filters.view} />)}
      </PropertyGrid>
    </div>
  );
}

async function FeedContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const mode = await getBrowsingMode(first(params.mode));
  const initial = {
    province: first(params.province), district: first(params.district), sector: first(params.sector), cell: first(params.cell), village: first(params.village), landmark: first(params.landmark), type: first(params.type), rent: first(params.rent), min: first(params.min), max: first(params.max), amenities: first(params.amenities), sort: first(params.sort), q: first(params.q), lat: first(params.lat), lng: first(params.lng), locality: first(params.locality), bedrooms: first(params.bedrooms), bathrooms: first(params.bathrooms), furnished: first(params.furnished), unfurnished: first(params.unfurnished), verified: first(params.verified),
  };
  const current = { ...initial, featured: first(params.featured), view: first(params.view), sort: initial.sort ?? "recommended" };
  const hasFilters = Boolean(initial.province || initial.district || initial.sector || initial.cell || initial.village || initial.landmark || initial.type || initial.rent || initial.min || initial.max || initial.amenities || initial.q || (initial.lat && initial.lng) || initial.bedrooms || initial.bathrooms || initial.furnished || initial.unfurnished || initial.verified || current.featured);
  return (
    <>
      <header className="relative mb-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 px-5 py-9 shadow-dropdown sm:px-8 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-400/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-emerald-300/10 blur-3xl" />
        <svg aria-hidden="true" viewBox="0 0 1200 320" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-[0.06]" preserveAspectRatio="none">
          <path d="M0 280 120 180 240 250 360 140 480 230 600 120 720 220 840 150 960 250 1080 170 1200 260V320H0Z" fill="white" />
          <path d="M0 300 150 220 300 280 450 200 600 270 750 190 900 280 1050 210 1200 290V320H0Z" fill="white" />
        </svg>
        <div className="relative mx-auto max-w-4xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-brand-200 backdrop-blur">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand-300" aria-hidden="true" />
            {mode === "short_stay" ? "Short stays in Rwanda" : "Rent in Rwanda"}
          </span>
          <h1 className="mt-4 text-balance font-display text-3xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl">
            {mode === "short_stay" ? "Find a place for a few nights or a week." : "Find a room you can trust, direct from landlords."}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            {mode === "short_stay"
              ? "Browse short-stay homes with nightly and weekly rates across Rwanda. Switch to monthly rentals anytime."
              : "Browse rental homes across Rwanda, compare the details that matter, and pay only when you are ready to contact a landlord."}
          </p>
          <div className="mt-5"><MarketSwitcher initialMode={mode} /></div>
          <HomeSearch
            mode={mode}
            initial={{
              province: initial.province,
              district: initial.district,
              sector: initial.sector,
              cell: initial.cell,
              village: initial.village,
              landmark: initial.landmark,
              q: initial.q,
              type: initial.type,
              rent: initial.rent,
            }}
          />
        </div>
      </header>
      <Filters initial={current} mode={mode} showSearch={false} />
      <section aria-label="Browse available rooms" className="min-w-0">
        <Suspense fallback={<div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-48 animate-pulse rounded-xl bg-surface-muted" />)}</div>}>
          <ListingFeed params={params} mode={mode} />
        </Suspense>
      </section>
      {!hasFilters && <HomeSections mode={mode} />}
    </>
  );
}

export default function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl bg-surface-muted" />}>
          <FeedContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
