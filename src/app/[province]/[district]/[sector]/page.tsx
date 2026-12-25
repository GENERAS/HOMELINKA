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
  getSectorBySlugs,
  getSectorStats,
  titleCase,
} from "@/lib/areas";

type Params = { province: string; district: string; sector: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { province, district, sector } = await params;
  const match = await getSectorBySlugs(province, district, sector);
  if (!match) return {};

  const provinceName = titleCase(match.province.name);
  const districtName = titleCase(match.district.name);
  const sectorName = titleCase(match.sector.name);
  return {
    title: `Houses & rooms for rent in ${sectorName}, ${districtName}`,
    description: `Browse available houses and rooms for rent in ${sectorName}, ${districtName}, ${provinceName}, Rwanda. Direct landlord contacts, no broker fees.`,
    alternates: {
      canonical: `/${match.province.slug}/${match.district.slug}/${match.sector.slug}`,
    },
    openGraph: {
      title: `Houses & rooms for rent in ${sectorName}, ${districtName}`,
      url: `/${match.province.slug}/${match.district.slug}/${match.sector.slug}`,
    },
  };
}

async function SectorContent({ params }: { params: Promise<Params> }) {
  const { province, district, sector } = await params;
  const match = await getSectorBySlugs(province, district, sector);
  if (
    !match ||
    !match.province.slug ||
    !match.district.slug ||
    !match.sector.slug
  ) {
    notFound();
  }

  const provinceName = titleCase(match.province.name);
  const districtName = titleCase(match.district.name);
  const sectorName = titleCase(match.sector.name);
  const base = `/${match.province.slug}/${match.district.slug}`;
  const mode = await getBrowsingMode();
  const [allSectors, area] = await Promise.all([
    getSectorStats(match.district.code, mode),
    getAreaListings({
      provinceCode: match.province.code,
      districtCode: match.district.code,
      sectorCode: match.sector.code,
      mode,
    }),
  ]);
  const siblings = allSectors.filter(
    (item) => item.code !== match.sector.code && item.listingCount > 0,
  );

  return (
    <div className="space-y-8">
      <section>
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Areas", href: "/areas" },
            { label: provinceName, href: `/${match.province.slug}` },
            { label: districtName, href: base },
            { label: sectorName },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink ">
            {mode === "short_stay" ? "Short stays" : "Houses & rooms for rent"} in {sectorName}, {districtName}
          </h1>
          <MarketSwitcher initialMode={mode} compact />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-secondary ">
          Browse {area.total} available{" "}
          {area.total === 1 ? "listing" : "listings"} in {sectorName},{" "}
          {districtName} ({provinceName}). {browsingLabel(mode)} shown. Contact the landlord directly — no
          broker fees.
        </p>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink ">
            {browsingLabel(mode)} in {sectorName}
          </h2>
          <Link
            href={`/?province=${match.province.code}&district=${match.district.code}&sector=${match.sector.code}${mode === "short_stay" ? "&mode=short_stay" : ""}`}
            className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-600 hover:underline"
          >
            Open filters
          </Link>
        </div>
        <AreaListings
          items={area.items}
          total={area.total}
          areaLabel={sectorName}
          feedHref={`/?province=${match.province.code}&district=${match.district.code}&sector=${match.sector.code}`}
          mode={mode}
          alertArea={{
            provinceCode: match.province.code,
            districtCode: match.district.code,
            sectorCode: match.sector.code,
          }}
        />
      </section>

      {siblings.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-ink ">
            Other sectors in {districtName}
          </h2>
          <AreaGrid
            items={siblings.map((item) => ({
              name: titleCase(item.name),
              href: `${base}/${item.slug}`,
              count: item.listingCount,
            }))}
          />
        </section>
      )}
    </div>
  );
}

export default function SectorPage({ params }: { params: Promise<Params> }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 xl:px-8">
        <Suspense fallback={<AreaSkeleton />}>
          <SectorContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
