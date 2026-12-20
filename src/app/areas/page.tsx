import type { Metadata } from "next";
import { Suspense } from "react";

import { AreaExplorer } from "@/components/area-explorer";
import { AreaSkeleton } from "@/components/area-skeleton";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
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
  const [provinces, districts, previews] = await Promise.all([
    getProvinceStats(),
    getAllDistrictStats(),
    getAreaPreviews(),
  ]);

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Areas" }]}
        />
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Find a room by area
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-secondary">
          Pick a province or search a district. See real available rooms and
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
