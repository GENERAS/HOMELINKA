import type { Metadata } from "next";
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
  const [provinces, districts, previews] = await Promise.all([
    getProvinceStats(mode),
    getAllDistrictStats(mode),
    getAreaPreviews(400, mode),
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
