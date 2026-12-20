import Link from "next/link";

import { getAllDistrictStats, getProvinceStats, titleCase } from "@/lib/areas";
import { getPropertyTypeCounts } from "@/lib/listing-queries";
import { PROPERTY_TYPES, PROPERTY_TYPE_DESCRIPTIONS, type PropertyType } from "@/lib/listings";

function formatCount(count: number) {
  return count === 1 ? "1 home" : `${count} homes`;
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
    <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-bold tracking-tight text-ink sm:text-xl">
          {title}
        </h2>
        {description && <p className="mt-0.5 max-w-2xl text-xs text-secondary sm:text-sm">{description}</p>}
      </div>
      {href && action && (
        <Link href={href} className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-700 hover:underline sm:text-sm">
          {action}
        </Link>
      )}
    </div>
  );
}

export async function HomeSections() {
  const [provinces, districts, typeCounts] = await Promise.all([
    getProvinceStats(),
    getAllDistrictStats(),
    getPropertyTypeCounts(),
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
    <div className="mt-7 space-y-7">
      {!hasListings && (
        <section className="rounded-2xl border border-border bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink">New rooms are being added across Rwanda</h2>
          <p className="mt-1 text-sm text-secondary">Browse by area or list a rental so renters can find it as soon as it is available.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/areas" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white">Browse areas</Link>
            <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary">List your property</Link>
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
                href={`/?type=${encodeURIComponent(type.value)}`}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-white px-4 text-xs font-semibold text-secondary hover:border-brand-300 hover:text-brand-700"
              >
                {type.label}
                <span className="ml-2 hidden text-[10px] font-medium text-muted sm:inline">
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
                className="flex min-h-14 items-center justify-between gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-bold text-ink shadow-card hover:border-brand-300"
              >
                <span className="truncate">{titleCase(province.name)}</span>
                <span className="shrink-0 text-xs font-semibold text-brand-700">{formatCount(province.listingCount)}</span>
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
                    className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-3 text-xs font-semibold text-secondary hover:border-brand-300 hover:text-brand-700"
                  >
                    {titleCase(district.name)}
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-brand-100 bg-brand-50 p-4 sm:p-6">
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
            <li key={step.title} className="rounded-xl bg-white p-3">
              <span className="text-[11px] font-bold uppercase tracking-wide text-brand-700">0{index + 1}</span>
              <h3 className="mt-0.5 text-sm font-bold text-ink">{step.title}</h3>
              <p className="mt-0.5 text-xs text-secondary">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
