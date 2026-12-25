import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { MarketSwitcher } from "@/components/market-switcher";
import { PublicPage } from "@/components/public-page";
import { getPropertyTypeCounts } from "@/lib/listing-queries";
import { getBrowsingMode } from "@/lib/market";
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_DESCRIPTIONS,
} from "@/lib/listings";

export const metadata: Metadata = {
  title: "Property types",
  description:
    "Browse available property types across HomeLinka with real listing counts.",
};

async function PropertyTypeCards() {
  const mode = await getBrowsingMode();
  const counts = await getPropertyTypeCounts(mode);
  const modeSuffix = mode === "short_stay" ? "&mode=short_stay" : "";
  const countByType = new Map(
    counts
      .filter(
        (row): row is { propertyType: string; listingCount: number } =>
          typeof row.propertyType === "string",
      )
      .map((row) => [row.propertyType, row.listingCount]),
  );
  const activeTypes = PROPERTY_TYPES.filter(
    (type) => (countByType.get(type.value) ?? 0) > 0,
  );

  if (activeTypes.length === 0) {
    return (
      <p className="mt-5 rounded-xl border border-dashed border-border-strong bg-white p-6 text-center text-sm text-muted">
        No property types have available listings right now. Check back soon or
        browse all areas.
      </p>
    );
  }

  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {activeTypes.map((type) => (
        <Link
          key={type.value}
          href={`/?type=${encodeURIComponent(type.value)}${modeSuffix}`}
          className="flex min-h-32 flex-col justify-between rounded-2xl border border-border bg-white p-4 hover:border-brand-500"
        >
          <span>
            <span className="block text-base font-bold text-ink">
              {type.label}
            </span>
            <span className="mt-1 block text-sm text-muted">
              {PROPERTY_TYPE_DESCRIPTIONS[type.value]}
            </span>
          </span>
          <span className="mt-3 text-xs font-semibold text-brand-600">
            {countByType.get(type.value)} available
          </span>
        </Link>
      ))}
    </div>
  );
}

export default function PropertyTypesPage() {
  return (
    <PublicPage className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">Property types</h1>
        <MarketSwitcher compact />
      </div>
      <p className="mt-1 text-sm text-muted">
        Every category below has currently available places. Counts come from
        live listings.
      </p>
      <Suspense
        fallback={
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="h-32 animate-pulse rounded-2xl bg-surface-muted"
              />
            ))}
          </div>
        }
      >
        <PropertyTypeCards />
      </Suspense>
      <p className="mt-5 text-sm text-secondary">
        Prefer to browse by place?{" "}
        <Link href="/areas" className="font-semibold text-brand-600 underline">
          Explore areas
        </Link>
      </p>
    </PublicPage>
  );
}
