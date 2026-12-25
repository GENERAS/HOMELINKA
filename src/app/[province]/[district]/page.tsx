import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AreaGrid } from "@/components/area-grid";
import { AreaListings } from "@/components/area-listings";
import { AreaSkeleton } from "@/components/area-skeleton";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MarketSwitcher } from "@/components/market-switcher";
import { getBrowsingMode } from "@/lib/market";
import { browsingLabel } from "@/lib/short-stay";
import {
  getAreaListings,
  getDistrictBySlugs,
  getSectorStats,
  titleCase,
} from "@/lib/areas";

type Params = { province: string; district: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { province: provinceSlug, district: districtSlug } = await params;
  const match = await getDistrictBySlugs(provinceSlug, districtSlug);
  if (!match) return {};

  const provinceName = titleCase(match.province.name);
  const districtName = titleCase(match.district.name);
  return {
    title: `Houses & rooms for rent in ${districtName}, ${provinceName}`,
    description: `Browse available houses and rooms for rent in ${districtName}, ${provinceName}, Rwanda. Direct landlord contacts, no broker fees.`,
    alternates: {
      canonical: `/${match.province.slug}/${match.district.slug}`,
    },
    openGraph: {
      title: `Houses & rooms for rent in ${districtName}, ${provinceName}`,
      url: `/${match.province.slug}/${match.district.slug}`,
    },
  };
}

async function DistrictContent({ params }: { params: Promise<Params> }) {
  const { province: provinceSlug, district: districtSlug } = await params;
  const match = await getDistrictBySlugs(provinceSlug, districtSlug);
  if (!match || !match.province.slug || !match.district.slug) notFound();

  const provinceName = titleCase(match.province.name);
  const districtName = titleCase(match.district.name);
  const mode = await getBrowsingMode();
  const [sectors, area] = await Promise.all([
    getSectorStats(match.district.code, mode),
    getAreaListings({
      provinceCode: match.province.code,
      districtCode: match.district.code,
      mode,
    }),
  ]);

  return (
    <div className="space-y-8">
      <section>
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Areas", href: "/areas" },
            { label: provinceName, href: `/${match.province.slug}` },
            { label: districtName },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink ">
            {mode === "short_stay" ? "Short stays" : "Houses & rooms for rent"} in {districtName}, {provinceName}
          </h1>
          <MarketSwitcher initialMode={mode} compact />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-secondary ">
          Browse {area.total} available{" "}
          {area.total === 1 ? "listing" : "listings"} across{" "}
          {sectors.length} {sectors.length === 1 ? "sector" : "sectors"} in{" "}
          {districtName}. {browsingLabel(mode)} shown. Contact the landlord directly — no broker fees.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-ink ">
          Sectors in {districtName}
        </h2>
        <AreaGrid
          items={sectors.map((sector) => ({
            name: titleCase(sector.name),
            href: `/${match.province.slug}/${match.district.slug}/${sector.slug}`,
            count: sector.listingCount,
          }))}
        />
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink ">
            {browsingLabel(mode)} in {districtName}
          </h2>
          <Link
            href={`/?province=${match.province.code}&district=${match.district.code}${mode === "short_stay" ? "&mode=short_stay" : ""}`}
            className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-600 hover:underline"
          >
            Open filters
          </Link>
        </div>
        <AreaListings
          items={area.items}
          total={area.total}
          areaLabel={districtName}
          feedHref={`/?province=${match.province.code}&district=${match.district.code}`}
          mode={mode}
          alertArea={{
            provinceCode: match.province.code,
            districtCode: match.district.code,
          }}
        />
      </section>
    </div>
  );
}

export default function DistrictPage({
  params,
}: {
  params: Promise<Params>;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 xl:px-8">
        <Suspense fallback={<AreaSkeleton />}>
          <DistrictContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
