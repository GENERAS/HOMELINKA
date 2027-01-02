import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AreaExplorer } from "@/components/area-explorer";
import { AreaSkeleton } from "@/components/area-skeleton";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MarketSwitcher } from "@/components/market-switcher";
import { getBrowsingMode } from "@/lib/market";
import { browsingLabel } from "@/lib/short-stay";
import {
  getAreaPreviews,
  getAllDistrictStats,
  getPopularPlaces,
  getProvinceStats,
} from "@/lib/areas";

export const metadata: Metadata = {
  title: "Browse areas across Rwanda",
  description:
    "Browse available houses and rooms for rent by province and district across Rwanda. Direct landlord contacts, no broker fees.",
  alternates: { canonical: "/areas" },
};

async function AreasContent() {
  const mode = await getBrowsingMode();
  const [provinces, districts, previews, popularPlaces] = await Promise.all([
    getProvinceStats(mode),
    getAllDistrictStats(mode),
    getAreaPreviews(400, mode),
    getPopularPlaces(mode),
  ]);

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Areas" }]}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Find {browsingLabel(mode).toLowerCase()} by area
          </h1>
          <MarketSwitcher initialMode={mode} compact />
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-secondary">
          Pick a province or search a district. See real available {mode === "short_stay" ? "short stays" : "rooms"} and
          contact landlords directly.
        </p>
      </section>
      <AreaExplorer
        provinces={provinces}
        districts={districts}
        previews={previews}
      />
      {popularPlaces.length > 0 && (
        <section className="space-y-2 rounded-2xl border border-border bg-white p-4 sm:p-5">
          <div>
            <h2 className="text-base font-bold text-ink sm:text-lg">Popular areas and landmarks</h2>
            <p className="text-xs text-muted">
              Names come from real listings and known Rwandan places. Counts reflect currently available homes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {popularPlaces.map((place) => (
              <Link
                key={`${place.kind}-${place.name}`}
                href={`/?q=${encodeURIComponent(place.name)}${mode === "short_stay" ? "&mode=short_stay" : ""}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-strong bg-surface-muted px-3 text-xs font-semibold text-secondary transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
              >
                <span>{place.name}</span>
                {place.districtName && <span className="text-muted">· {place.districtName}</span>}
                <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-brand-700">
                  {place.listingCount > 0 ? place.listingCount : place.kind === "landmark" ? "landmark" : "area"}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function AreasPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 xl:px-8">
        <Suspense fallback={<AreaSkeleton />}>
          <AreasContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
