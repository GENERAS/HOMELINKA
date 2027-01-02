"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { PROPERTY_TYPES } from "@/lib/listings";
import type {
  CellOption,
  DistrictOption,
  ProvinceOption,
  SectorOption,
  VillageOption,
} from "@/lib/locations-types";
import { bandsForMode, type BrowsingMode } from "@/lib/short-stay";

type AreaSuggestion = {
  kind: "sector" | "district" | "landmark" | "popular_area";
  label: string;
  provinceCode: number;
  districtCode: number;
  sectorCode: string | null;
  provinceName: string;
  districtName: string;
};

export type HomeSearchInitial = {
  province?: string;
  district?: string;
  sector?: string;
  cell?: string;
  village?: string;
  landmark?: string;
  q?: string;
  type?: string;
  rent?: string;
};

const RECENT_KEY = "inzu_recent_areas";

function readRecent(): AreaSuggestion[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is AreaSuggestion =>
          item != null &&
          typeof item === "object" &&
          typeof item.label === "string" &&
          Number.isInteger(item.provinceCode) &&
          Number.isInteger(item.districtCode),
      )
      .slice(0, 3);
  } catch {
    return [];
  }
}

function rememberArea(item: AreaSuggestion) {
  const next = [
    item,
    ...readRecent().filter((entry) => entry.label !== item.label),
  ].slice(0, 3);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    return next;
  }
  return next;
}

export function HomeSearch({
  mode = "long_term",
  initial,
}: {
  mode?: BrowsingMode;
  initial?: HomeSearchInitial;
}) {
  const router = useRouter();
  const bands = bandsForMode(mode);
  const [query, setQuery] = useState(initial?.q ?? "");
  const [propertyType, setPropertyType] = useState(initial?.type ?? "");
  const [rent, setRent] = useState(initial?.rent ?? "");
  const [suggestions, setSuggestions] = useState<AreaSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recent, setRecent] = useState<AreaSuggestion[]>([]);

  const [provinces, setProvinces] = useState<ProvinceOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [sectors, setSectors] = useState<SectorOption[]>([]);
  const [cells, setCells] = useState<CellOption[]>([]);
  const [villages, setVillages] = useState<VillageOption[]>([]);
  const [province, setProvince] = useState(initial?.province ?? "");
  const [district, setDistrict] = useState(initial?.district ?? "");
  const [sector, setSector] = useState(initial?.sector ?? "");
  const [cell, setCell] = useState(initial?.cell ?? "");
  const [village, setVillage] = useState(initial?.village ?? "");
  const [landmark, setLandmark] = useState(initial?.landmark ?? "");
  const [showLocationFilters, setShowLocationFilters] = useState(
    Boolean(initial?.province || initial?.district || initial?.sector || initial?.cell || initial?.village || initial?.landmark),
  );

  const timer = useRef<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  const suggestionHits = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current);
      abort.current?.abort();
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

  function resetCascade() {
    setProvince("");
    setDistrict("");
    setSector("");
    setCell("");
    setVillage("");
    setLandmark("");
    setDistricts([]);
    setSectors([]);
    setCells([]);
    setVillages([]);
  }

  function scheduleSuggestions(value: string) {
    setQuery(value);
    resetCascade();
    setShowSuggestions(true);
    if (timer.current != null) window.clearTimeout(timer.current);
    abort.current?.abort();
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    timer.current = window.setTimeout(async () => {
      const now = Date.now();
      suggestionHits.current = suggestionHits.current.filter((at) => now - at < 60_000);
      if (suggestionHits.current.length >= 20) return;
      suggestionHits.current.push(now);
      const controller = new AbortController();
      abort.current = controller;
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

  function chooseArea(item: AreaSuggestion) {
    const isPlace = item.kind === "landmark" || item.kind === "popular_area";
    setQuery(isPlace ? item.label.split(",")[0].trim() : item.label);
    setSuggestions([]);
    setShowSuggestions(false);
    setRecent(rememberArea(item));
    if (isPlace) {
      resetCascade();
      return;
    }
    setProvince(String(item.provinceCode));
    setDistrict(String(item.districtCode));
    setSector(item.sectorCode ?? "");
    setCell("");
    setVillage("");
    setLandmark("");
    setCells([]);
    setVillages([]);
  }

  function changeProvince(value: string) {
    setProvince(value);
    setDistrict("");
    setSector("");
    setCell("");
    setVillage("");
    setDistricts([]);
    setSectors([]);
    setCells([]);
    setVillages([]);
  }

  function changeDistrict(value: string) {
    setDistrict(value);
    setSector("");
    setCell("");
    setVillage("");
    setSectors([]);
    setCells([]);
    setVillages([]);
  }

  function changeSector(value: string) {
    setSector(value);
    setCell("");
    setVillage("");
    setCells([]);
    setVillages([]);
  }

  function changeCell(value: string) {
    setCell(value);
    setVillage("");
    setVillages([]);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (province) params.set("province", province);
    if (district) params.set("district", district);
    if (sector) params.set("sector", sector);
    if (cell) params.set("cell", cell);
    if (village) params.set("village", village);
    if (landmark.trim()) params.set("landmark", landmark.trim());
    if (!province && !landmark.trim() && query.trim()) {
      params.set("q", query.trim());
    }
    if (propertyType) params.set("type", propertyType);
    if (rent) params.set("rent", rent);
    if (mode === "short_stay") params.set("mode", "short_stay");
    const search = params.toString();
    router.push(search ? `/?${search}` : "/");
  }

  function clear() {
    setQuery("");
    setPropertyType("");
    setRent("");
    setSuggestions([]);
    setShowSuggestions(false);
    resetCascade();
    router.push(mode === "short_stay" ? "/?mode=short_stay" : "/");
  }

  const fieldClass =
    "min-h-12 w-full rounded-2xl border border-border bg-white px-3.5 py-3 text-sm font-medium text-ink shadow-sm outline-none transition-colors placeholder:text-muted focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-surface-muted disabled:text-muted";
  const labelClass =
    "mb-2 block text-xs font-black uppercase tracking-[0.14em] text-muted";
  const cascadeClass =
    "min-h-11 w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm font-medium text-ink outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-surface-muted disabled:text-muted";
  const chosenLevels = [province, district, sector, cell, village, landmark.trim()].filter(Boolean).length;

  return (
    <form
      onSubmit={submit}
      className="mt-6 rounded-3xl border border-white/10 bg-white p-4 shadow-modal sm:p-5"
    >
      <div className="grid gap-3 xs:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
        <div className="relative xs:col-span-2 lg:col-span-1">
          <label htmlFor="home-location" className={labelClass}>
            {mode === "short_stay" ? "Where do you want to stay?" : "Where do you want to live?"}
          </label>
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            >
              <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <input
              id="home-location"
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showSuggestions && suggestions.length > 0}
              aria-controls="home-location-suggestions"
              placeholder="Choose a location or landmark"
              value={query}
              onChange={(event) => scheduleSuggestions(event.target.value)}
              onFocus={() => {
                setRecent(readRecent());
                setShowSuggestions(true);
              }}
              onBlur={() =>
                window.setTimeout(() => setShowSuggestions(false), 150)
              }
              onKeyDown={(event) => {
                if (event.key === "Escape") setShowSuggestions(false);
              }}
              autoComplete="off"
              className={`${fieldClass} pl-9`}
            />
          </div>
          {showSuggestions && suggestions.length > 0 && (
            <ul
              id="home-location-suggestions"
              role="listbox"
              className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-border bg-white p-1.5 shadow-dropdown"
            >
              {suggestions.map((item) => (
                <li
                  key={`${item.kind}-${item.districtCode}-${item.sectorCode ?? ""}`}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => chooseArea(item)}
                    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm text-secondary transition-colors hover:bg-brand-50 hover:text-brand-700"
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
        </div>

        <div>
          <label htmlFor="home-property-type" className={labelClass}>
            Property type
          </label>
          <select
            id="home-property-type"
            value={propertyType}
            onChange={(event) => setPropertyType(event.target.value)}
            className={fieldClass}
          >
            <option value="">Any property</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="home-budget" className={labelClass}>
            {mode === "short_stay" ? "Nightly budget" : "Monthly budget"}
          </label>
          <select
            id="home-budget"
            value={rent}
            onChange={(event) => setRent(event.target.value)}
            className={fieldClass}
          >
            <option value="">Any budget</option>
            {bands.map((band) => (
              <option key={band.value} value={band.value}>
                {band.label} RWF
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 xs:col-span-2 lg:col-span-1">
          <button
            type="submit"
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-brand-600 px-5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-brand-700 hover:shadow-card active:translate-y-0 active:scale-[0.98]"
          >
            {mode === "short_stay" ? "Search stays" : "Search homes"}
          </button>
          <button type="button" onClick={clear} className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-border-strong bg-white px-4 text-sm font-bold text-secondary transition-colors hover:bg-surface-muted">
            Clear
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <button
          type="button"
          aria-expanded={showLocationFilters}
          onClick={() => setShowLocationFilters((value) => !value)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-800"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4" aria-hidden="true">
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          {showLocationFilters ? "Hide exact location filters" : "Exact location filters"}
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-black uppercase tracking-wider text-brand-600">
            {chosenLevels > 0 ? `${chosenLevels} selected` : "6 levels"}
          </span>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={`h-4 w-4 transition-transform ${showLocationFilters ? "rotate-180" : ""}`} aria-hidden="true">
            <path d="m5 7 5 5 5-5" />
          </svg>
        </button>
        {chosenLevels > 0 && (
          <button
            type="button"
            onClick={resetCascade}
            className="inline-flex min-h-11 items-center px-2 text-xs font-bold text-muted underline hover:text-brand-700"
          >
            Clear location levels
          </button>
        )}
      </div>

      {showLocationFilters && (
        <div className="mt-2 grid grid-cols-2 gap-2.5 rounded-2xl border border-border bg-surface-muted/70 p-3 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <label htmlFor="home-province" className={labelClass}>Province</label>
            <select id="home-province" value={province} onChange={(event) => changeProvince(event.target.value)} className={cascadeClass}>
              <option value="">All provinces</option>
              {provinces.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="home-district" className={labelClass}>District</label>
            <select id="home-district" value={district} onChange={(event) => changeDistrict(event.target.value)} disabled={!province} className={cascadeClass}>
              <option value="">{province ? "All districts" : "Choose province"}</option>
              {districts.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="home-sector" className={labelClass}>Sector</label>
            <select id="home-sector" value={sector} onChange={(event) => changeSector(event.target.value)} disabled={!district} className={cascadeClass}>
              <option value="">{district ? "All sectors" : "Choose district"}</option>
              {sectors.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="home-cell" className={labelClass}>Cell</label>
            <select id="home-cell" value={cell} onChange={(event) => changeCell(event.target.value)} disabled={!sector} className={cascadeClass}>
              <option value="">{sector ? "All cells" : "Choose sector"}</option>
              {cells.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="home-village" className={labelClass}>Village</label>
            <select id="home-village" value={village} onChange={(event) => setVillage(event.target.value)} disabled={!cell} className={cascadeClass}>
              <option value="">{cell ? "All villages" : "Choose cell"}</option>
              {villages.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </div>
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <label htmlFor="home-landmark" className={labelClass}>Landmark</label>
            <input
              id="home-landmark"
              type="search"
              value={landmark}
              onChange={(event) => setLandmark(event.target.value)}
              placeholder="e.g. Remera, KCC"
              className={cascadeClass}
            />
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-muted">Recent:</span>
          {recent.map((item) => (
            <button
              key={`${item.districtCode}-${item.sectorCode ?? ""}`}
              type="button"
              onClick={() => chooseArea(item)}
              className="inline-flex min-h-11 items-center rounded-full bg-surface-muted px-3 font-semibold text-secondary hover:bg-brand-50 hover:text-brand-600"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
