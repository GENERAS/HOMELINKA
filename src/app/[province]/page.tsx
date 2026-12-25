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
  getDistrictStats,
  getProvinceBySlug,
  titleCase,
} from "@/lib/areas";

type Params = { province: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { province: slug } = await params;
  const province = await getProvinceBySlug(slug);
  if (!province) return {};

  const name = titleCase(province.name);
  return {
    title: `Houses & rooms for rent in ${name}`,
    description: `Browse available houses and rooms for rent in ${name}, Rwanda. Contact landlords directly with no broker fees.`,
    alternates: { canonical: `/${province.slug}` },
    openGraph: {
      title: `Houses & rooms for rent in ${name}`,
      url: `/${province.slug}`,
    },
  };
}

async function ProvinceContent({ params }: { params: Promise<Params> }) {
  const { province: slug } = await params;
  const province = await getProvinceBySlug(slug);
  if (!province || !province.slug) notFound();

  const name = titleCase(province.name);
  const mode = await getBrowsingMode();
  const [districts, area] = await Promise.all([
    getDistrictStats(province.code, mode),
    getAreaListings({ provinceCode: province.code, mode }),
  ]);

  return (
    <div className="space-y-8">
      <section>
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Areas", href: "/areas" },
            { label: name },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink ">
            {mode === "short_stay" ? "Short stays" : "Houses & rooms for rent"} in {name}
          </h1>
          <MarketSwitcher initialMode={mode} compact />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-secondary ">
          Browse {area.total} available{" "}
          {area.total === 1 ? "listing" : "listings"} across{" "}
          {districts.length} {districts.length === 1 ? "district" : "districts"} in{" "}
          {name}. {browsingLabel(mode)} shown. Contact the landlord directly - no broker fees.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-ink ">
          Districts in {name}
        </h2>
        <AreaGrid
          items={districts.map((district) => ({
            name: titleCase(district.name),
            href: `/${province.slug}/${district.slug}`,
            count: district.listingCount,
          }))}
        />
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink ">
            {browsingLabel(mode)} in {name}
          </h2>
          <Link
            href={`/?province=${province.code}${mode === "short_stay" ? "&mode=short_stay" : ""}`}
            className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-600 hover:underline"
          >
            Open filters
          </Link>
        </div>
        <AreaListings
          items={area.items}
          total={area.total}
          areaLabel={name}
          feedHref={`/?province=${province.code}`}
          mode={mode}
        />
      </section>
    </div>
  );
}

export default function ProvincePage({
  params,
}: {
  params: Promise<Params>;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 xl:px-8">
        <Suspense fallback={<AreaSkeleton />}>
          <ProvinceContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
