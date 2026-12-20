"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { PropertyGrid } from "@/components/property-grid";
import type { AreaPreviews, AreaStat, DistrictStat } from "@/lib/areas";

type AreaCardProps = {
  name: string;
  subtitle?: string;
  href: string;
  count: number;
  imageUrl: string | null;
  priority?: boolean;
};

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function countLabel(count: number): string {
  return `${count} ${count === 1 ? "listing" : "listings"}`;
}

function AreaCard({
  name,
  subtitle,
  href,
  count,
  imageUrl,
  priority = false,
}: AreaCardProps) {
  return (
    <article className="min-w-0">
      <Link href={href} className="group block min-w-0">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-surface-muted">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={`${name} rooms`}
              fill
              priority={priority}
              sizes="(max-width: 519px) 78vw, (max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-50 via-surface to-brand-100">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-10 w-10 text-brand-300"
                aria-hidden="true"
              >
                <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
            </div>
          )}
          <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-brand-700 shadow-sm">
            {countLabel(count)}
          </span>
        </div>
        <div className="pt-2">
          <h3 className="truncate text-sm font-bold text-ink group-hover:text-brand-700">
            {name}
          </h3>
          {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
        </div>
      </Link>
    </article>
  );
}

export function AreaExplorer({
  provinces,
  districts,
  previews,
}: {
  provinces: AreaStat[];
  districts: DistrictStat[];
  previews: AreaPreviews;
}) {
  const [selectedProvince, setSelectedProvince] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  const provinceByCode = useMemo(
    () => new Map(provinces.map((province) => [province.code, province])),
    [provinces],
  );

  const normalizedQuery = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    return districts
      .filter((district) => {
        const province = provinceByCode.get(district.provinceCode);
        return [district.name, province?.name ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      })
      .sort((a, b) => b.listingCount - a.listingCount)
      .slice(0, 12);
  }, [districts, normalizedQuery, provinceByCode]);

  const selectedProvinceRow = selectedProvince
    ? provinceByCode.get(selectedProvince)
    : null;

  const selectedDistricts = useMemo(() => {
    if (!selectedProvince) return [];
    return districts
      .filter((district) => district.provinceCode === selectedProvince)
      .sort((a, b) => b.listingCount - a.listingCount)
      .slice(0, 18);
  }, [districts, selectedProvince]);

  const popularDistricts = useMemo(
    () => [...districts].sort((a, b) => b.listingCount - a.listingCount).slice(0, 8),
    [districts],
  );

  function districtHref(district: DistrictStat): string {
    const province = provinceByCode.get(district.provinceCode);
    if (province?.slug && district.slug) {
      return `/${province.slug}/${district.slug}`;
    }
    return `/?province=${district.provinceCode}&district=${district.code}`;
  }

  function provinceHref(province: AreaStat): string {
    if (province.slug) return `/${province.slug}`;
    return `/?province=${province.code}`;
  }

  function districtCard(district: DistrictStat, priority = false) {
    const province = provinceByCode.get(district.provinceCode);
    const preview =
      previews.districts[Number(district.code)] ??
      previews.provinces[district.provinceCode];
    return (
      <AreaCard
        key={district.code}
        name={titleCase(district.name)}
        subtitle={province ? titleCase(province.name) : undefined}
        href={districtHref(district)}
        count={district.listingCount}
        imageUrl={preview?.imageUrl ?? null}
        priority={priority}
      />
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-border bg-white p-3 shadow-card sm:p-4">
        <form onSubmit={(event) => event.preventDefault()} className="relative">
          <label htmlFor="area-search" className="sr-only">
            Search areas
          </label>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id="area-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a district or province"
            className="min-h-12 w-full rounded-xl border border-border-strong bg-white pl-9 pr-3 text-sm font-medium text-secondary outline-none focus:border-brand-500"
          />
        </form>
        <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setSelectedProvince(null)}
            className={
              "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold " +
              (selectedProvince === null
                ? "border-brand-500 bg-brand-500 text-white"
                : "border-border-strong bg-white text-secondary hover:border-brand-400")
            }
          >
            All areas
          </button>
          {provinces.map((province) => {
            const active = selectedProvince === province.code;
            return (
              <button
                key={province.code}
                type="button"
                onClick={() => {
                  setSelectedProvince(active ? null : Number(province.code));
                  setQuery("");
                }}
                aria-pressed={active}
                className={
                  "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold " +
                  (active
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-border-strong bg-white text-secondary hover:border-brand-400")
                }
              >
                {titleCase(province.name)}
                <span className="ml-2 text-xs opacity-75">{province.listingCount}</span>
              </button>
            );
          })}
        </div>
      </section>

      {normalizedQuery ? (
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Areas matching “{query.trim()}”</h2>
            <p className="text-xs text-muted">{searchResults.length} areas</p>
          </div>
          {searchResults.length > 0 ? (
            <PropertyGrid>{searchResults.map((district, index) => districtCard(district, index < 4))}</PropertyGrid>
          ) : (
            <div className="rounded-2xl border border-dashed border-border-strong bg-white p-8 text-center">
              <p className="text-sm text-secondary">No district matches that search. Try a province or another district.</p>
            </div>
          )}
        </section>
      ) : selectedProvinceRow ? (
        <section>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-ink">
                Districts in {titleCase(selectedProvinceRow.name)}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Choose a district to see rooms in that area.
              </p>
            </div>
            <Link
              href={provinceHref(selectedProvinceRow)}
              className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-700 hover:underline"
            >
              View province
            </Link>
          </div>
          <PropertyGrid>
            {selectedDistricts.map((district, index) => districtCard(district, index < 4))}
          </PropertyGrid>
        </section>
      ) : (
        <>
          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-ink">Popular areas</h2>
                <p className="mt-0.5 text-xs text-muted">Districts with the most available rooms right now.</p>
              </div>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-700 hover:underline"
              >
                Search all rooms
              </Link>
            </div>
            <PropertyGrid rail>
              {popularDistricts.map((district, index) => districtCard(district, index < 4))}
            </PropertyGrid>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold text-ink">Browse by province</h2>
            <PropertyGrid>
              {provinces.map((province, index) => (
                <AreaCard
                  key={province.code}
                  name={titleCase(province.name)}
                  subtitle={provinceDistrictCount(districts, Number(province.code))}
                  href={provinceHref(province)}
                  count={province.listingCount}
                  imageUrl={previews.provinces[Number(province.code)]?.imageUrl ?? null}
                  priority={index < 4}
                />
              ))}
            </PropertyGrid>
          </section>
        </>
      )}
    </div>
  );
}

function provinceDistrictCount(
  districts: DistrictStat[],
  provinceCode: number,
): string {
  const total = districts.filter((district) => district.provinceCode === provinceCode).length;
  return `${total} ${total === 1 ? "district" : "districts"}`;
}
