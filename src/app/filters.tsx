"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { NearYouButton } from "@/components/near-you-button";
import {
  AMENITIES,
  PROPERTY_TYPES,
  SORT_OPTIONS,
} from "@/lib/listings";
import { bandsForMode, bandForMode, type BrowsingMode } from "@/lib/short-stay";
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
  landmark?: string;
  lat?: string;
  lng?: string;
  locality?: string;
  bedrooms?: string;
  bathrooms?: string;
  furnished?: string;
  unfurnished?: string;
  verified?: string;
  featured?: string;
  view?: string;
  mode?: string;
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
  "landmark",
  "lat",
  "lng",
  "locality",
  "bedrooms",
  "bathrooms",
  "furnished",
  "unfurnished",
  "verified",
  "featured",
  "view",
  "mode",
] as const;

function Chip({
  onClick,
  active,
  children,
}: {
  onClick: () => void;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 text-sm font-medium transition-colors " +
        (active
          ? "border-brand-500 bg-brand-500 text-white"
          : "border-border-strong bg-white text-secondary hover:border-brand-500")
      }
    >
      {children}
    </button>
  );
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function FilterGroup({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="border-b border-border last:border-b-0">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-4 w-4 text-muted"
          aria-hidden="true"
        >
          <path d="m5 7 5 5 5-5" />
        </svg>
      </summary>
      <div className="space-y-4 pb-4">{children}</div>
    </details>
  );
}

function buildHref(
  values: CurrentFilters,
  basePath: string,
  mode: BrowsingMode,
): string {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = values[key];
    if (value) params.set(key, value);
  }
  if (mode === "short_stay") params.set("mode", "short_stay");
  else params.delete("mode");
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

function optionLabel(
  options: { code: number | string; name: string }[],
  value: string | undefined,
): string | undefined {
  if (!value) return undefined;
  return options.find((option) => String(option.code) === value)?.name ?? value;
}

export function Filters({
  initial,
  basePath = "/",
  renterMode = false,
  showSearch = true,
  mode = "long_term",
}: {
  initial: CurrentFilters;
  basePath?: string;
  renterMode?: boolean;
  showSearch?: boolean;
  mode?: BrowsingMode;
}) {
  const router = useRouter();
  const bands = bandsForMode(mode);
  const [filters, setFilters] = useState<CurrentFilters>(initial);
  const [provinces, setProvinces] = useState<ProvinceOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [sectors, setSectors] = useState<SectorOption[]>([]);
  const [cells, setCells] = useState<CellOption[]>([]);
  const [villages, setVillages] = useState<VillageOption[]>([]);
  const [query, setQuery] = useState(initial.q ?? "");
  const [minInput, setMinInput] = useState(initial.min ?? "");
  const [maxInput, setMaxInput] = useState(initial.max ?? "");
  const [landmarkInput, setLandmarkInput] = useState(initial.landmark ?? "");
  const [suggestions, setSuggestions] = useState<AreaSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [open, setOpen] = useState(false);
  const suggestionTimer = useRef<number | null>(null);
  const suggestionAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    return () => {
      if (suggestionTimer.current != null) {
        window.clearTimeout(suggestionTimer.current);
      }
      suggestionAbort.current?.abort();
    };
  }, []);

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

  const province = filters.province ?? "";
  const district = filters.district ?? "";
  const sector = filters.sector ?? "";
  const cell = filters.cell ?? "";
  const selectedAmenities = (filters.amenities ?? "")
    .split(",")
    .filter(Boolean);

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
    router.push(buildHref(values, basePath, mode));
  }

  function resetArea(next: Partial<CurrentFilters>) {
    go({
      ...next,
      district: undefined,
      sector: undefined,
      cell: undefined,
      village: undefined,
      landmark: undefined,
      lat: undefined,
      lng: undefined,
      locality: undefined,
    });
    setLandmarkInput("");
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
        return;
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
      landmark: undefined,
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

  function clearAll() {
    setQuery("");
    setMinInput("");
    setMaxInput("");
    setLandmarkInput("");
    setFilters({});
    router.push(buildHref({}, basePath, mode));
  }

  const activeFilterCount =
    (province || district || sector || cell || filters.village || filters.landmark ? 1 : 0) +
    (filters.type ? 1 : 0) +
    (filters.rent || filters.min || filters.max ? 1 : 0) +
    selectedAmenities.length +
    (filters.q ? 1 : 0) +
    (filters.lat ? 1 : 0) +
    (filters.bedrooms ? 1 : 0) +
    (filters.bathrooms ? 1 : 0) +
    (filters.furnished || filters.unfurnished ? 1 : 0) +
    (filters.verified ? 1 : 0);

  const areaChips = [
    optionLabel(provinces, filters.province),
    optionLabel(districts, filters.district),
    optionLabel(sectors, filters.sector),
    optionLabel(cells, filters.cell),
    filters.village,
    filters.landmark,
  ].filter(Boolean) as string[];

  const budgetLabel = filters.min || filters.max
    ? `${filters.min ? Number(filters.min).toLocaleString("en-US") : "0"}-${filters.max ? Number(filters.max).toLocaleString("en-US") : "any"} RWF`
    : bandForMode(mode, filters.rent)?.label;

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (areaChips.length > 0) {
    activeChips.push({
      key: "area",
      label: areaChips.join(" › "),
      clear: () => {
        setLandmarkInput("");
        resetArea({ province: undefined });
      },
    });
  }
  if (filters.q) {
    activeChips.push({ key: "q", label: `“${filters.q}”`, clear: () => go({ q: undefined }) });
  }
  if (filters.type) {
    activeChips.push({
      key: "type",
      label: PROPERTY_TYPES.find((type) => type.value === filters.type)?.label ?? filters.type,
      clear: () => go({ type: undefined }),
    });
  }
  if (budgetLabel) {
    activeChips.push({
      key: "budget",
      label: budgetLabel,
      clear: () => {
        setMinInput("");
        setMaxInput("");
        go({ rent: undefined, min: undefined, max: undefined });
      },
    });
  }
  for (const amenity of selectedAmenities) {
    activeChips.push({
      key: `amenity-${amenity}`,
      label: AMENITIES.find((item) => item.value === amenity)?.label ?? amenity,
      clear: () => toggleAmenity(amenity),
    });
  }
  if (filters.bedrooms) {
    activeChips.push({
      key: "bedrooms",
      label: `${filters.bedrooms}+ bedrooms`,
      clear: () => go({ bedrooms: undefined }),
    });
  }
  if (filters.bathrooms) {
    activeChips.push({
      key: "bathrooms",
      label: `${filters.bathrooms}+ bathrooms`,
      clear: () => go({ bathrooms: undefined }),
    });
  }
  if (filters.furnished || filters.unfurnished) {
    activeChips.push({
      key: "furnishing",
      label: filters.furnished ? "Furnished" : "Unfurnished",
      clear: () => go({ furnished: undefined, unfurnished: undefined }),
    });
  }
  if (filters.verified) {
    activeChips.push({
      key: "verified",
      label: "Verified only",
      clear: () => go({ verified: undefined }),
    });
  }

  const selectClass =
    "min-h-11 w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm font-medium text-secondary outline-none focus:border-brand-500 disabled:opacity-60";

  const searchForm = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setShowSuggestions(false);
        go({ q: query.trim() || undefined });
      }}
      className="relative min-w-0 flex-1"
    >
      <input
        type="search"
        aria-label="Search by area, landmark or popular area"
        placeholder="Search area or landmark"
        value={query}
        onChange={(event) => scheduleSuggestions(event.target.value)}
        onFocus={() => setShowSuggestions(true)}
        onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)}
        autoComplete="off"
        className="min-h-11 w-full rounded-xl border border-border-strong bg-white px-3 text-sm font-medium text-secondary outline-none focus:border-brand-500"
      />
      {showSuggestions && suggestions.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-border bg-white shadow-lg">
          {suggestions.map((item) => (
            <li key={`${item.kind}-${item.districtCode}-${item.sectorCode ?? ""}`}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pickSuggestion(item)}
                className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-secondary hover:bg-brand-50"
              >
                <span>{item.label}</span>
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {item.kind}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );

  const filterControls = (
    <div>
      <FilterGroup title="Location" defaultOpen>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
          <select
            aria-label="Province"
            value={province}
            onChange={(event) => resetArea({ province: event.target.value || undefined })}
            className={selectClass}
          >
            <option value="">All provinces</option>
            {provinces.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            aria-label="District"
            value={district}
            onChange={(event) =>
              go({
                district: event.target.value || undefined,
                sector: undefined,
                cell: undefined,
                village: undefined,
                lat: undefined,
                lng: undefined,
                locality: undefined,
              })
            }
            disabled={!province}
            className={selectClass}
          >
            <option value="">All districts</option>
            {districts.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Sector"
            value={sector}
            onChange={(event) =>
              go({
                sector: event.target.value || undefined,
                cell: undefined,
                village: undefined,
                lat: undefined,
                lng: undefined,
                locality: undefined,
              })
            }
            disabled={!district}
            className={selectClass}
          >
            <option value="">All sectors</option>
            {sectors.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Cell"
            value={cell}
            onChange={(event) =>
              go({
                cell: event.target.value || undefined,
                village: undefined,
                lat: undefined,
                lng: undefined,
                locality: undefined,
              })
            }
            disabled={!sector}
            className={selectClass}
          >
            <option value="">All cells</option>
            {cells.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Village"
            value={filters.village ?? ""}
            onChange={(event) =>
              go({
                village: event.target.value || undefined,
                lat: undefined,
                lng: undefined,
                locality: undefined,
              })
            }
            disabled={!cell}
            className={selectClass}
          >
            <option value="">All villages</option>
            {villages.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              go({ landmark: landmarkInput.trim() || undefined });
            }}
            className="col-span-2 md:col-span-1"
          >
            <label htmlFor="filter-landmark" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
              Landmark
            </label>
            <div className="flex gap-2">
              <input
                id="filter-landmark"
                type="search"
                placeholder="e.g. KCC, Remera"
                value={landmarkInput}
                onChange={(event) => setLandmarkInput(event.target.value)}
                className={selectClass}
              />
              <button
                type="submit"
                className="min-h-11 shrink-0 rounded-xl border border-brand-500 px-3 text-xs font-bold text-brand-600 hover:bg-brand-50"
              >
                Apply
              </button>
            </div>
          </form>
        </div>
      </FilterGroup>

      <FilterGroup title={mode === "short_stay" ? "Nightly budget" : "Monthly budget"} defaultOpen>
        <FilterRow label="Quick ranges">
          <Chip onClick={() => go({ rent: undefined })} active={!filters.rent && !filters.min && !filters.max}>
            Any
          </Chip>
          {bands.map((band) => (
            <Chip
              key={band.value}
              onClick={() => {
                setMinInput("");
                setMaxInput("");
                go({ rent: band.value, min: undefined, max: undefined });
              }}
              active={filters.rent === band.value}
            >
              {band.label}
            </Chip>
          ))}
        </FilterRow>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            go({
              min: minInput.trim() || undefined,
              max: maxInput.trim() || undefined,
              rent: undefined,
            });
          }}
          className="grid grid-cols-2 gap-2"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
              {mode === "short_stay" ? "Min per night" : "Min rent"}
            </label>
            <input
              type="number"
              min={0}
              placeholder="0"
              value={minInput}
              onChange={(event) => setMinInput(event.target.value)}
              className={selectClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
              {mode === "short_stay" ? "Max per night" : "Max rent"}
            </label>
            <input
              type="number"
              min={0}
              placeholder="Any"
              value={maxInput}
              onChange={(event) => setMaxInput(event.target.value)}
              className={selectClass}
            />
          </div>
          <button
            type="submit"
            className="col-span-2 min-h-11 rounded-xl border border-brand-500 px-3 py-2 text-sm font-semibold text-brand-600"
          >
            {mode === "short_stay" ? "Apply nightly range" : "Apply rent range"}
          </button>
        </form>
      </FilterGroup>

      <FilterGroup title="Property" defaultOpen>
        <FilterRow label="Type">
          <Chip onClick={() => go({ type: undefined })} active={!filters.type}>
            All
          </Chip>
          {PROPERTY_TYPES.map((type) => (
            <Chip
              key={type.value}
              onClick={() => go({ type: type.value })}
              active={filters.type === type.value}
            >
              {type.label}
            </Chip>
          ))}
        </FilterRow>
        {renterMode && (
          <>
            <FilterRow label="Bedrooms">
              <Chip onClick={() => go({ bedrooms: undefined })} active={!filters.bedrooms}>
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
              <Chip onClick={() => go({ bathrooms: undefined })} active={!filters.bathrooms}>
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
          </>
        )}
      </FilterGroup>

      <FilterGroup title="Amenities">
        <FilterRow label="Available features">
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
      </FilterGroup>

      {renterMode && (
        <FilterGroup title="Verification">
          <FilterRow label="Listing confirmation">
            <Chip onClick={() => go({ verified: undefined })} active={!filters.verified}>
              All listings
            </Chip>
            <Chip onClick={() => go({ verified: "1" })} active={filters.verified === "1"}>
              Verified only
            </Chip>
          </FilterRow>
        </FilterGroup>
      )}
    </div>
  );

  return (
    <div className="sticky top-[4.5rem] z-10 -mx-4 mb-4 border-b border-border bg-white/95 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-3 sm:shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        {showSearch && searchForm}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 items-center rounded-xl border border-border-strong bg-white px-3 text-sm font-semibold text-secondary"
        >
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-2 rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
        <NearYouButton appearance="inline" />
        <label className="ml-auto flex min-h-11 items-center gap-2 text-xs font-semibold text-muted">
          <span className="hidden sm:inline">Sort</span>
          <select
            aria-label="Sort results"
            value={filters.sort ?? "recommended"}
            onChange={(event) =>
              go({
                sort: event.target.value === "recommended" ? undefined : event.target.value,
              })
            }
            className="min-h-11 rounded-xl border border-border-strong bg-white px-3 text-sm font-medium text-secondary outline-none focus:border-brand-500"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {activeChips.length > 0 && (
        <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-3 text-xs font-semibold text-brand-700"
            >
              <span className="max-w-[220px] truncate">{chip.label}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex min-h-9 shrink-0 items-center px-2 text-xs font-semibold text-muted underline"
          >
            Clear all
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[4.5rem] z-20">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/45"
          />
          <div
            role="dialog"
            aria-label="Filters"
            className="absolute inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto rounded-t-2xl border border-border bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:left-auto sm:right-0 sm:max-h-none sm:w-[420px] sm:rounded-none sm:border-y-0 sm:border-r-0"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Filters</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-sm font-semibold text-secondary"
              >
                Close
              </button>
            </div>
            <NearYouButton />
            {filterControls}
            <div className="sticky bottom-0 -mx-4 mt-4 border-t border-border bg-white px-4 pt-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-12 w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white"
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
