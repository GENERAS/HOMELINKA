"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { NearYouButton } from "@/components/near-you-button";
import {
  AMENITIES,
  PROPERTY_TYPES,
  RENT_BANDS,
  SORT_OPTIONS,
} from "@/lib/listings";
import type {
  CellOption,
  DistrictOption,
  ProvinceOption,
  SectorOption,
  VillageOption,
} from "@/lib/locations-types";

type AreaSuggestion = {
  kind: "sector" | "district";
  label: string;
  provinceCode: number;
  districtCode: number;
  sectorCode: string | null;
  provinceName: string;
  districtName: string;
};

export type CurrentFilters = {
  province?: string;
  district?: string;
  sector?: string;
  cell?: string;
  village?: string;
  type?: string;
  rent?: string;
  min?: string;
  max?: string;
  amenities?: string;
  sort?: string;
  q?: string;
  lat?: string;
  lng?: string;
  locality?: string;
  bedrooms?: string;
  bathrooms?: string;
  furnished?: string;
  unfurnished?: string;
  verified?: string;
};

const KEYS = [
  "province",
  "district",
  "sector",
  "cell",
  "village",
  "type",
  "rent",
  "min",
  "max",
  "amenities",
  "sort",
  "q",
  "lat",
  "lng",
  "locality",
  "bedrooms",
  "bathrooms",
  "furnished",
  "unfurnished",
  "verified",
] as const;

function Chip({
  onClick,
  active,
  children,
}: {
  onClick: () => void;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 text-sm font-medium transition-colors " +
        (active
          ? "border-brand-500 bg-brand-500 text-white"
          : "border-border-strong bg-white text-secondary hover:border-brand-500   ")
      }
    >
      {children}
    </button>
  );
}

function FilterRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function buildHref(values: CurrentFilters, basePath: string): string {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = values[key];
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Filters({
  initial,
  basePath = "/",
  renterMode = false,
}: {
  initial: CurrentFilters;
  basePath?: string;
  renterMode?: boolean;
}) {
  const router = useRouter();
  const [filters, setFilters] = useState<CurrentFilters>(initial);
  const [provinces, setProvinces] = useState<ProvinceOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [sectors, setSectors] = useState<SectorOption[]>([]);
  const [cells, setCells] = useState<CellOption[]>([]);
  const [villages, setVillages] = useState<VillageOption[]>([]);
  const [query, setQuery] = useState(initial.q ?? "");
  const [minInput, setMinInput] = useState(initial.min ?? "");
  const [maxInput, setMaxInput] = useState(initial.max ?? "");
  const [suggestions, setSuggestions] = useState<AreaSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [open, setOpen] = useState(false);
  const suggestionTimer = useRef<number | null>(null);
  const suggestionAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (suggestionTimer.current != null) {
        window.clearTimeout(suggestionTimer.current);
      }
      suggestionAbort.current?.abort();
    };
  }, []);

  const province = filters.province ?? "";
  const district = filters.district ?? "";
  const sector = filters.sector ?? "";
  const cell = filters.cell ?? "";
  const village = filters.village ?? "";
  const selectedAmenities = (filters.amenities ?? "")
    .split(",")
    .filter(Boolean);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/locations/provinces")
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setProvinces(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!province) return;
    let cancelled = false;
    fetch(`/api/locations/districts?province=${province}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setDistricts(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [province]);

  useEffect(() => {
    if (!district) return;
    let cancelled = false;
    fetch(`/api/locations/sectors?district=${district}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setSectors(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [district]);

  useEffect(() => {
    if (!sector) return;
    let cancelled = false;
    fetch(`/api/locations/cells?sector=${sector}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setCells(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sector]);

  useEffect(() => {
    if (!cell) return;
    let cancelled = false;
    fetch(`/api/locations/villages?cell=${cell}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setVillages(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cell]);

  function go(next: Partial<CurrentFilters>) {
    const values = { ...filters, ...next };
    setFilters(values);
    router.push(buildHref(values, basePath));
  }

  function resetArea(next: Partial<CurrentFilters>) {
    go({
      ...next,
      district: undefined,
      sector: undefined,
      cell: undefined,
      village: undefined,
      lat: undefined,
      lng: undefined,
      locality: undefined,
    });
    setDistricts([]);
    setSectors([]);
    setCells([]);
    setVillages([]);
  }

  function scheduleSuggestions(value: string) {
    setQuery(value);
    setShowSuggestions(true);
    if (suggestionTimer.current != null) {
      window.clearTimeout(suggestionTimer.current);
    }
    suggestionAbort.current?.abort();
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    suggestionTimer.current = window.setTimeout(async () => {
      const controller = new AbortController();
      suggestionAbort.current = controller;
      try {
        const res = await fetch(
          `/api/locations/search?q=${encodeURIComponent(value.trim())}`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = (await res.json()) as { data?: AreaSuggestion[] };
        setSuggestions(data.data ?? []);
      } catch {
        // Abort or network failure; keep the previous suggestions.
      }
    }, 250);
  }

  function pickSuggestion(item: AreaSuggestion) {
    setSuggestions([]);
    setShowSuggestions(false);
    setQuery(item.label);
    go({
      province: String(item.provinceCode),
      district: String(item.districtCode),
      sector: item.sectorCode ?? undefined,
      cell: undefined,
      village: undefined,
      lat: undefined,
      lng: undefined,
      locality: undefined,
      q: undefined,
    });
  }

  function toggleAmenity(value: string) {
    const next = selectedAmenities.includes(value)
      ? selectedAmenities.filter((item) => item !== value)
      : [...selectedAmenities, value];
    go({ amenities: next.length > 0 ? next.join(",") : undefined });
  }

  const hasAnyFilter = Boolean(
    filters.province ||
      filters.district ||
      filters.sector ||
      filters.cell ||
      filters.village ||
      filters.type ||
      filters.rent ||
      filters.min ||
      filters.max ||
      filters.amenities ||
      filters.q ||
      filters.lat ||
      filters.lng ||
      filters.bedrooms ||
      filters.bathrooms ||
      filters.furnished ||
      filters.unfurnished ||
      filters.verified ||
      (filters.sort && filters.sort !== "recommended"),
  );

  const selectClass =
    "min-h-11 w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm font-medium text-secondary outline-none focus:border-brand-500 disabled:opacity-60   ";

  const activeFilterCount =
    (province || district || sector || cell || village ? 1 : 0) +
    (filters.type ? 1 : 0) +
    (filters.rent || filters.min || filters.max ? 1 : 0) +
    selectedAmenities.length +
    (filters.q ? 1 : 0) +
    (filters.lat ? 1 : 0) +
    (filters.bedrooms ? 1 : 0) +
    (filters.bathrooms ? 1 : 0) +
    (filters.furnished || filters.unfurnished ? 1 : 0) +
    (filters.verified ? 1 : 0) +
    (filters.sort && filters.sort !== "recommended" ? 1 : 0);

  const filterControls = (
    <div className="space-y-4">
      <NearYouButton />

      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          Location
        </p>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
          <select
            aria-label="Province"
            value={province}
            onChange={(e) => {
              const value = e.target.value;
              resetArea({ province: value || undefined });
            }}
            className={selectClass}
          >
            <option value="">All provinces</option>
            {provinces.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="District"
            value={district}
            onChange={(e) => {
              const value = e.target.value;
              go({
                district: value || undefined,
                sector: undefined,
                cell: undefined,
                village: undefined,
                lat: undefined,
                lng: undefined,
                locality: undefined,
              });
              setSectors([]);
              setCells([]);
              setVillages([]);
            }}
            disabled={!province}
            className={selectClass}
          >
            <option value="">All districts</option>
            {districts.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sector"
            value={sector}
            onChange={(e) => {
              const value = e.target.value;
              go({
                sector: value || undefined,
                cell: undefined,
                village: undefined,
                lat: undefined,
                lng: undefined,
                locality: undefined,
              });
              setCells([]);
              setVillages([]);
            }}
            disabled={!district}
            className={selectClass}
          >
            <option value="">All sectors</option>
            {sectors.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Cell"
            value={cell}
            onChange={(e) => {
              const value = e.target.value;
              go({
                cell: value || undefined,
                village: undefined,
                lat: undefined,
                lng: undefined,
                locality: undefined,
              });
              setVillages([]);
            }}
            disabled={!sector}
            className={selectClass}
          >
            <option value="">All cells</option>
            {cells.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Village"
            value={village}
            onChange={(e) => {
              const value = e.target.value;
              go({
                village: value || undefined,
                lat: undefined,
                lng: undefined,
                locality: undefined,
              });
            }}
            disabled={!cell}
            className={selectClass}
          >
            <option value="">All villages</option>
            {villages.map((v) => (
              <option key={v.code} value={v.code}>
                {v.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort"
            value={filters.sort ?? "recommended"}
            onChange={(e) =>
              go({
                sort:
                  e.target.value === "recommended" ? undefined : e.target.value,
              })
            }
            className={selectClass}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          go({
            min: minInput.trim() ? minInput.trim() : undefined,
            max: maxInput.trim() ? maxInput.trim() : undefined,
          });
        }}
        className="grid grid-cols-2 gap-2"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
            Min rent
          </label>
          <input
            type="number"
            min={0}
            placeholder="0"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            className={selectClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
            Max rent
          </label>
          <input
            type="number"
            min={0}
            placeholder="Any"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            className={selectClass}
          />
        </div>
        <button
          type="submit"
          className="col-span-2 min-h-11 rounded-xl border border-brand-500 px-3 py-2 text-sm font-semibold text-brand-600 "
        >
          Apply rent range
        </button>
      </form>

      <FilterRow label="Type">
        <Chip onClick={() => go({ type: undefined })} active={!filters.type}>
          All
        </Chip>
        {PROPERTY_TYPES.map((t) => (
          <Chip
            key={t.value}
            onClick={() => go({ type: t.value })}
            active={filters.type === t.value}
          >
            {t.label}
          </Chip>
        ))}
      </FilterRow>

      <FilterRow label="Monthly budget">
        <Chip onClick={() => go({ rent: undefined })} active={!filters.rent}>
          Any
        </Chip>
        {RENT_BANDS.map((b) => (
          <Chip
            key={b.value}
            onClick={() => go({ rent: b.value })}
            active={filters.rent === b.value}
          >
            {b.label}
          </Chip>
        ))}
      </FilterRow>

      {renterMode && (
        <>
          <FilterRow label="Bedrooms">
            <Chip
              onClick={() => go({ bedrooms: undefined })}
              active={!filters.bedrooms}
            >
              Any
            </Chip>
            {[1, 2, 3, 4].map((count) => (
              <Chip
                key={count}
                onClick={() => go({ bedrooms: String(count) })}
                active={filters.bedrooms === String(count)}
              >
                {count}+
              </Chip>
            ))}
          </FilterRow>

          <FilterRow label="Bathrooms">
            <Chip
              onClick={() => go({ bathrooms: undefined })}
              active={!filters.bathrooms}
            >
              Any
            </Chip>
            {[1, 2, 3].map((count) => (
              <Chip
                key={count}
                onClick={() => go({ bathrooms: String(count) })}
                active={filters.bathrooms === String(count)}
              >
                {count}+
              </Chip>
            ))}
          </FilterRow>

          <FilterRow label="Furnishing">
            <Chip
              onClick={() => go({ furnished: undefined, unfurnished: undefined })}
              active={!filters.furnished && !filters.unfurnished}
            >
              Any
            </Chip>
            <Chip
              onClick={() => go({ furnished: "1", unfurnished: undefined })}
              active={filters.furnished === "1"}
            >
              Furnished
            </Chip>
            <Chip
              onClick={() => go({ unfurnished: "1", furnished: undefined })}
              active={filters.unfurnished === "1"}
            >
              Unfurnished
            </Chip>
          </FilterRow>

          <FilterRow label="Verification">
            <Chip
              onClick={() => go({ verified: undefined })}
              active={!filters.verified}
            >
              All listings
            </Chip>
            <Chip
              onClick={() => go({ verified: "1" })}
              active={filters.verified === "1"}
            >
              Verified only
            </Chip>
          </FilterRow>
        </>
      )}

      <FilterRow label="Amenities">
        {AMENITIES.map((amenity) => (
          <Chip
            key={amenity.value}
            onClick={() => toggleAmenity(amenity.value)}
            active={selectedAmenities.includes(amenity.value)}
          >
            {amenity.label}
          </Chip>
        ))}
      </FilterRow>

      {hasAnyFilter && (
        <button
          type="button"
          onClick={() => router.push(basePath)}
          className="inline-flex min-h-11 items-center text-xs font-semibold text-muted underline hover:text-brand-600"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div>
      <div className="relative">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setShowSuggestions(false);
            go({ q: query.trim() || undefined });
          }}
          className="flex flex-col gap-2 xs:flex-row md:flex-col"
        >
          <input
            type="search"
            aria-label="Search by area, landmark or popular area"
            placeholder="Search area or landmark, e.g. Kimironko"
            value={query}
            onChange={(e) => scheduleSuggestions(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() =>
              window.setTimeout(() => setShowSuggestions(false), 150)
            }
            autoComplete="off"
            className="min-h-11 w-full rounded-xl border border-border-strong bg-white px-3 py-2.5 text-sm font-medium text-secondary outline-none focus:border-brand-500   "
          />
          <button
            type="submit"
            className="min-h-11 shrink-0 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 md:w-full"
          >
            Search
          </button>
        </form>
        {showSuggestions && suggestions.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-border bg-white shadow-lg  ">
            {suggestions.map((item) => (
              <li key={`${item.kind}-${item.districtCode}-${item.sectorCode ?? ""}`}>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pickSuggestion(item)}
                  className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-secondary hover:bg-brand-50  "
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    {item.kind}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-11 rounded-xl border border-border-strong bg-white px-3 py-2 text-sm font-semibold text-secondary   "
        >
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-1 rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
        <NearYouButton />
      </div>

      <div className="mt-4 hidden md:block">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
            Filters
          </h2>
          {activeFilterCount > 0 && (
            <span className="text-xs font-semibold text-brand-600 ">
              {activeFilterCount} active
            </span>
          )}
        </div>
        {filterControls}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/45"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-2xl border border-border bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl  "
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink ">
                Filters
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-11 rounded-lg border border-border-strong px-3 py-1.5 text-sm font-semibold text-secondary  "
              >
                Close
              </button>
            </div>
            {filterControls}
            <div className="sticky bottom-0 -mx-4 mt-4 border-t border-border bg-white px-4 pt-3  ">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  go({
                    min: minInput.trim() ? minInput.trim() : undefined,
                    max: maxInput.trim() ? maxInput.trim() : undefined,
                  });
                }}
                className="min-h-12 w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-600"
              >
                Show results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
