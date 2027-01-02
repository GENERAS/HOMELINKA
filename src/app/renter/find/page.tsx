import { Suspense } from "react";

import { Filters, type CurrentFilters } from "@/app/filters";
import { ListingCard } from "@/components/listing-card";
import { PropertyViewToggle, type PropertyView } from "@/components/property-view-toggle";
import { SearchTracker } from "@/components/search-tracker";
import { countPublicListings, findPublicListings } from "@/lib/listing-queries";
import {
  buildRenterConditions,
  firstParam,
  orderRenterListings,
  parseRenterFilters,
  searchFiltersToRecord,
  type RenterSearchParams,
} from "@/lib/renter-search";
import { getSeekerPhone } from "@/lib/seeker-session";
import { PROPERTY_TYPES } from "@/lib/listings";
import { getBrowsingMode } from "@/lib/market";
import { browsingLabel } from "@/lib/short-stay";

import { MarketSwitcher } from "@/components/market-switcher";

import { EmptyState, PageHeader } from "../ui";
import { SaveSearch } from "./save-search";

export const metadata = { title: "Find properties" };

const RAW_KEYS = [
  "province",
  "district",
  "sector",
  "cell",
  "village",
  "type",
  "rent",
  "min",
  "max",
  "amenities",
  "sort",
  "q",
  "bedrooms",
  "bathrooms",
  "furnished",
  "unfurnished",
  "verified",
  "featured",
  "mode",
] as const;

export default async function FindPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<RenterSearchParams>;
}) {
  const [params, phone] = await Promise.all([searchParams, getSeekerPhone()]);
  if (!phone) return null;

  const mode = await getBrowsingMode(firstParam(params.mode));
  const filters = parseRenterFilters(params, mode);
  const view: PropertyView = firstParam(params.view) === "list" ? "list" : "grid";
  const conditions = buildRenterConditions(filters);
  const [listings, total] = await Promise.all([
    findPublicListings(conditions, 48, orderRenterListings(filters)),
    countPublicListings(conditions),
  ]);

  const initial: CurrentFilters = {};
  for (const key of RAW_KEYS) {
    const value = firstParam(params[key]);
    if (value) initial[key] = value;
  }

  const filterRecord = searchFiltersToRecord(filters);
  const typeLabel = filters.type
    ? PROPERTY_TYPES.find((type) => type.value === filters.type)?.label
    : null;
  const headingParts = [
    filters.sector ?? filters.district ? "Selected area" : null,
    typeLabel,
    filters.bedrooms ? `${filters.bedrooms}+ bedrooms` : null,
    filters.max ? `up to ${filters.max.toLocaleString("en-US")} RWF` : null,
  ].filter(Boolean);

  const searchName =
    headingParts.length > 0
      ? headingParts.join(" · ").slice(0, 80)
      : "All available homes";

  return (
    <>
      <PageHeader
        eyebrow="Discover"
        title={`Find ${browsingLabel(mode).toLowerCase()}`}
        description="Search by location, budget and the features that matter to you. Verified and recently confirmed homes appear first."
        actions={
          <>
          <MarketSwitcher initialMode={mode} compact />
          <SaveSearch
            filters={filterRecord}
            defaultName={searchName}
          />
          </>
        }
      />

      <div className="space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <Filters initial={initial} basePath="/renter/find" renterMode mode={mode} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-[#26332F]">
            {total.toLocaleString("en-US")} {total === 1 ? (mode === "short_stay" ? "stay" : "home") : (mode === "short_stay" ? "stays" : "homes")}
            {headingParts.length > 0 && (
              <span className="font-medium text-[#78847F]">
                {" "}
                · {headingParts.join(" · ")}
              </span>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-[#9AA5A0]">
              Showing up to {listings.length} results
            </p>
            <Suspense fallback={null}>
              <PropertyViewToggle view={view} featured={filters.featured} />
            </Suspense>
          </div>
        </div>

        {listings.length === 0 ? (
          <EmptyState
            title={`No ${browsingLabel(mode).toLowerCase()} match these filters`}
            description="Try widening your budget or removing a feature. New places are added every day."
            actionHref="/renter/find"
            actionLabel="Clear filters"
          />
        ) : (
          <div className={view === "list" ? "grid gap-3" : "grid gap-5 sm:grid-cols-2 xl:grid-cols-3"}>
            {listings.map((listing, index) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                mode={mode}
                priority={index < 3}
                layout={view}
              />
            ))}
          </div>
        )}

        <SearchTracker
          filters={{
            q: filters.q ?? "",
            province: filters.province ?? null,
            district: filters.district ?? null,
            sector: filters.sector ?? null,
            cell: filters.cell ?? null,
            village: filters.village ?? null,
            propertyType: filters.type ?? null,
            minRent: filters.min ?? null,
            maxRent: filters.max ?? null,
          }}
          resultCount={total}
        />
      </div>
    </>
  );
}
