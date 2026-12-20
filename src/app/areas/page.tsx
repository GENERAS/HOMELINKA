import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AreaGrid } from "@/components/area-grid";
import { AreaSkeleton } from "@/components/area-skeleton";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  getAllDistrictStats,
  getProvinceStats,
  titleCase,
} from "@/lib/areas";

export const metadata: Metadata = {
  title: "Browse areas across Rwanda",
  description:
    "Browse available houses and rooms for rent by province, district and sector across Rwanda. Direct landlord contacts, no broker fees.",
  alternates: { canonical: "/areas" },
};

async function AreasContent() {
  const [provinces, districts] = await Promise.all([
    getProvinceStats(),
    getAllDistrictStats(),
  ]);

  return (
    <div className="space-y-10">
      <section>
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Areas" }]}
        />
        <h1 className="text-2xl font-extrabold tracking-tight text-ink ">
          Browse areas across Rwanda
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary ">
          Start with a province, then drill down to a district and sector to
          see available rooms near you.
        </p>
      </section>

      {provinces.map((province) => {
        const provinceDistricts = districts.filter(
          (district) => district.provinceCode === province.code,
        );
        const provinceName = titleCase(province.name);

        return (
          <section key={province.code}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold text-ink ">
                <Link
                  href={`/${province.slug}`}
                  className="inline-flex min-h-11 items-center hover:text-brand-600"
                >
                  {provinceName}
                </Link>
              </h2>
              <p className="text-xs text-muted">
                {provinceDistricts.length} districts · {province.listingCount}{" "}
                {province.listingCount === 1 ? "listing" : "listings"}
              </p>
            </div>
            <AreaGrid
              items={provinceDistricts.map((district) => ({
                name: titleCase(district.name),
                href: `/${province.slug}/${district.slug}`,
                count: district.listingCount,
              }))}
            />
          </section>
        );
      })}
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
