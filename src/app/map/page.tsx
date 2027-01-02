import { and, desc, eq, gte, isNotNull, lte } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { ListingsMap } from "@/components/listings-map";
import { MarketSwitcher } from "@/components/market-switcher";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { db } from "@/db";
import { listings } from "@/db/schema";
import { RWANDA_BOUNDS, isValidRwandaCoordinates } from "@/lib/geo";
import { propertyTypeLabel } from "@/lib/listings";
import { getBrowsingMode, marketFilter } from "@/lib/market";
import { browsingLabel, displayPrice } from "@/lib/short-stay";

export const metadata: Metadata = {
  title: "Map of available rooms",
  description:
    "Explore available rental rooms across Rwanda on a map, with approximate locations and direct landlord contacts.",
};

const rentFormat = new Intl.NumberFormat("en-RW");

async function MapContent() {
  const mode = await getBrowsingMode();
  const rows = await db
    .select({
      id: listings.id,
      title: listings.title,
      rentRwf: listings.rentRwf,
      nightlyRateRwf: listings.nightlyRateRwf,
      weeklyRateRwf: listings.weeklyRateRwf,
      accommodationMode: listings.accommodationMode,
      latitude: listings.latitude,
      longitude: listings.longitude,
      sectorName: listings.sectorName,
      districtName: listings.districtName,
      propertyType: listings.propertyType,
    })
    .from(listings)
    .where(
      and(
        eq(listings.status, "available"),
        marketFilter(mode),
        isNotNull(listings.latitude),
        isNotNull(listings.longitude),
        gte(listings.latitude, RWANDA_BOUNDS.minLatitude),
        lte(listings.latitude, RWANDA_BOUNDS.maxLatitude),
        gte(listings.longitude, RWANDA_BOUNDS.minLongitude),
        lte(listings.longitude, RWANDA_BOUNDS.maxLongitude),
      ),
    )
    .orderBy(desc(listings.createdAt))
    .limit(200);

  const items = rows.flatMap((row) => {
    const latitude = Number(row.latitude);
    const longitude = Number(row.longitude);
    if (!isValidRwandaCoordinates(latitude, longitude)) return [];
    return [
      {
        ...row,
        sectorName: row.sectorName ?? "Unknown sector",
        districtName: row.districtName ?? "Rwanda",
        latitude: Number(latitude.toFixed(3)),
        longitude: Number(longitude.toFixed(3)),
      },
    ];
  });

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-white p-5 text-sm text-secondary   ">
        <p className="font-semibold text-ink ">
          No mapped rooms yet.
        </p>
        <p className="mt-1">
          Check the latest rooms in the list while landlords add locations.
        </p>
        <Link
          href="/"
          className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Browse rooms
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ListingsMap listings={items} mode={mode} />
      <p className="rounded-xl bg-surface-muted p-3 text-xs text-secondary  ">
        Map pins show an approximate area (about 100 m) so landlord addresses
        stay private. Unlock a room to get the exact directions.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/listings/${item.id}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white p-3 hover:border-brand-500  "
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink ">
                  {item.title}
                </span>
                <span className="block truncate text-xs text-muted">
                  {propertyTypeLabel(item.propertyType)} · {item.sectorName},{" "}
                  {item.districtName}
                </span>
                <span className="mt-1 inline-block"><AccommodationBadge mode={item.accommodationMode} /></span>
              </span>
              <span className="shrink-0 text-sm font-bold text-brand-600 ">
                {rentFormat.format(displayPrice(item, mode).amount)} RWF / {displayPrice(item, mode).unit}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MapPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 xl:px-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold text-ink ">
              Map view
            </h1>
            <p className="text-sm text-muted">
              Explore available {browsingLabel("long_term").toLowerCase()} and short stays across Rwanda by area.
            </p>
          </div>
          <MarketSwitcher compact />
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-600 hover:underline "
          >
            Switch to list view
          </Link>
        </div>
        <Suspense
          fallback={
            <div className="h-[65vh] min-h-[340px] animate-pulse rounded-2xl bg-surface-muted " />
          }
        >
          <MapContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
