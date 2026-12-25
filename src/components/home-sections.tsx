import Link from "next/link";

import { getAllDistrictStats, getProvinceStats, titleCase } from "@/lib/areas";
import { getPropertyTypeCounts } from "@/lib/listing-queries";
import { PROPERTY_TYPES, PROPERTY_TYPE_DESCRIPTIONS, type PropertyType } from "@/lib/listings";
import { type BrowsingMode } from "@/lib/short-stay";

function formatCount(count: number, mode: BrowsingMode) {
  const noun = mode === "short_stay" ? "stay" : "home";
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

function SectionHeading({
  id,
  title,
  description,
  href,
  action,
}: {
  id?: string;
  title: string;
  description?: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
          {title}
        </h2>
        {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-secondary">{description}</p>}
      </div>
      {href && action && (
        <Link href={href} className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-4 text-sm font-bold text-brand-700 shadow-sm transition-colors hover:border-brand-300 hover:bg-brand-50">
          {action}
        </Link>
      )}
    </div>
  );
}

export async function HomeSections({ mode = "long_term" }: { mode?: BrowsingMode }) {
  const [provinces, districts, typeCounts] = await Promise.all([
    getProvinceStats(mode),
    getAllDistrictStats(mode),
    getPropertyTypeCounts(mode),
  ]);

  const activeProvinces = provinces.filter((province) => province.listingCount > 0);
  const provinceSlug = new Map(provinces.map((province) => [province.code, province.slug]));
  const popularDistricts = districts
    .filter((district) => district.listingCount > 0)
    .sort((a, b) => b.listingCount - a.listingCount)
    .slice(0, 6);
  const typeCountMap = new Map(typeCounts.map((row) => [row.propertyType, row.listingCount]));
  const activeTypes = PROPERTY_TYPES.filter((type) => (typeCountMap.get(type.value) ?? 0) > 0);
  const hasListings = activeProvinces.length > 0;

  return (
    <div className="mt-12 space-y-12">
      {!hasListings && (
        <section className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-8">
          <h2 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">New rooms are being added across Rwanda</h2>
          <p className="mt-2 text-sm leading-relaxed text-secondary">Browse by area or list a rental so renters can find it as soon as it is available.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/areas" className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.98]">Browse areas</Link>
            <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong bg-white px-5 text-sm font-bold text-ink transition-colors hover:bg-surface-muted">List your property</Link>
          </div>
        </section>
      )}

      {activeTypes.length > 0 && (
        <section aria-labelledby="property-types-heading">
          <SectionHeading id="property-types-heading" title="Browse by property type" />
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {activeTypes.map((type) => (
              <Link
                key={type.value}
                 href={`/?type=${encodeURIComponent(type.value)}${mode === "short_stay" ? "&mode=short_stay" : ""}`}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-white px-4 text-sm font-semibold text-secondary shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                {type.label}
                <span className="ml-2 hidden text-xs font-medium text-muted sm:inline">
                  {PROPERTY_TYPE_DESCRIPTIONS[type.value as PropertyType]}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {activeProvinces.length > 0 && (
        <section aria-labelledby="explore-rwanda-heading">
          <SectionHeading id="explore-rwanda-heading" title="Explore by location" href="/areas" action="All areas" />
          <div className="grid gap-2 xs:grid-cols-2 lg:grid-cols-4">
            {activeProvinces.map((province) => (
              <Link
                key={province.code}
                href={province.slug ? `/${province.slug}` : "/areas"}
                className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-border bg-white px-4 py-3 text-sm font-bold text-ink shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-dropdown"
              >
                <span className="truncate">{titleCase(province.name)}</span>
                <span className="shrink-0 text-xs font-semibold text-brand-700">{formatCount(province.listingCount, mode)}</span>
              </Link>
            ))}
          </div>
          {popularDistricts.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted">Popular:</span>
              {popularDistricts.map((district) => {
                const slug = provinceSlug.get(district.provinceCode);
                if (!slug || !district.slug) return null;
                return (
                  <Link
                    key={district.code}
                    href={`/${slug}/${district.slug}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-4 text-sm font-semibold text-secondary shadow-sm transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {titleCase(district.name)}
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-white p-5 shadow-card sm:p-8">
        <SectionHeading
          title="How HomeLinka works"
          description="Browse for free. Pay only when you are ready to contact a landlord."
          href="/how-it-works"
          action="Learn more"
        />
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Search", body: "Choose an area, type and budget." },
            { title: "Compare", body: "Review rent, deposit and amenities." },
            { title: "Unlock", body: "Pay 500 RWF to reveal the landlord contact." },
            { title: "Visit", body: "Inspect the room and agree directly." },
          ].map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
              <span className="text-xs font-black uppercase tracking-[0.16em] text-brand-700">0{index + 1}</span>
              <h3 className="mt-1 text-base font-black tracking-tight text-ink">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-secondary">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
