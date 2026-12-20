import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { savedSearches, searchEvents } from "@/db/schema";
import { PROPERTY_TYPES } from "@/lib/listings";
import { formatRwf } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

import { PageHeader } from "../ui";
import {
  SearchesManager,
  type RecentSearchItem,
  type SavedSearchItem,
} from "./searches-manager";

export const metadata = { title: "Recent searches" };

function filterQuery(raw: string | null): string {
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string" && value) params.set(key, value);
    }
    return params.toString();
  } catch {
    return "";
  }
}

function recentLabel(row: {
  query: string | null;
  sectorCode: string | null;
  propertyType: string | null;
  maxRentRwf: number | null;
  minRentRwf: number | null;
}): string {
  const parts = [
    row.query,
    row.sectorCode ? `Sector ${row.sectorCode}` : null,
    row.propertyType
      ? PROPERTY_TYPES.find((type) => type.value === row.propertyType)?.label ??
        row.propertyType.replaceAll("_", " ")
      : null,
    row.maxRentRwf != null
      ? `up to ${formatRwf(row.maxRentRwf)}`
      : row.minRentRwf != null
        ? `from ${formatRwf(row.minRentRwf)}`
        : null,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : "All available homes";
}

export default async function RecentSearchesPage() {
  const phone = await getSeekerPhone();
  if (!phone) return null;

  const [saved, recentRows] = await Promise.all([
    db.query.savedSearches.findMany({
      where: eq(savedSearches.seekerPhone, phone),
      orderBy: [desc(savedSearches.createdAt)],
    }),
    db.query.searchEvents.findMany({
      where: eq(searchEvents.seekerPhone, phone),
      orderBy: [desc(searchEvents.createdAt)],
      limit: 30,
    }),
  ]);

  const savedItems: SavedSearchItem[] = saved.map((item) => ({
    id: item.id,
    name: item.name,
    filters: item.filters,
    alertsEnabled: item.alertsEnabled,
    frequency: item.frequency,
    createdAt: item.createdAt.toISOString(),
    lastNotifiedAt: item.lastNotifiedAt?.toISOString() ?? null,
  }));

  const recent: RecentSearchItem[] = recentRows.map((row) => ({
    id: row.id,
    label: recentLabel(row),
    query: filterQuery(row.filters),
    resultCount: row.resultCount,
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <>
      <PageHeader
        eyebrow="My rental journey"
        title="Recent searches"
        description="Re-run a search, save it for later or turn on alerts for new matching homes."
        actions={
          <span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#5C6964]">
            {savedItems.length} saved · {recent.length} recent
          </span>
        }
      />
      <div className="px-4 py-5 sm:px-6 lg:px-8">
        <SearchesManager saved={savedItems} recent={recent} />
      </div>
    </>
  );
}
