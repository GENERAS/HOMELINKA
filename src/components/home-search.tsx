"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { PROPERTY_TYPES, RENT_BANDS } from "@/lib/listings";

type AreaSuggestion = {
  kind: "sector" | "district";
  label: string;
  provinceCode: number;
  districtCode: number;
  sectorCode: string | null;
  provinceName: string;
  districtName: string;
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
    // Storage can be unavailable; searching still works.
  }
  return next;
}

export function HomeSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<AreaSuggestion | null>(null);
  const [propertyType, setPropertyType] = useState("");
  const [rent, setRent] = useState("");
  const [suggestions, setSuggestions] = useState<AreaSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recent, setRecent] = useState<AreaSuggestion[]>([]);
  const timer = useRef<number | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current);
      abort.current?.abort();
    };
  }, []);

  function scheduleSuggestions(value: string) {
    setQuery(value);
    setSelected(null);
    setShowSuggestions(true);
    if (timer.current != null) window.clearTimeout(timer.current);
    abort.current?.abort();
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    timer.current = window.setTimeout(async () => {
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
        // Abort or network failure; keep the previous suggestions.
      }
    }, 250);
  }

  function chooseArea(item: AreaSuggestion) {
    setQuery(item.label);
    setSelected(item);
    setSuggestions([]);
    setShowSuggestions(false);
    setRecent(rememberArea(item));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (selected) {
      params.set("province", String(selected.provinceCode));
      params.set("district", String(selected.districtCode));
      if (selected.sectorCode) params.set("sector", selected.sectorCode);
    } else if (query.trim()) {
      params.set("q", query.trim());
    }
    if (propertyType) params.set("type", propertyType);
    if (rent) params.set("rent", rent);
    const search = params.toString();
    router.push(search ? `/?${search}` : "/");
  }

  function clear() {
    setQuery("");
    setSelected(null);
    setPropertyType("");
    setRent("");
    setSuggestions([]);
    setShowSuggestions(false);
    router.push("/");
  }

  const fieldClass =
    "min-h-12 w-full rounded-2xl border border-border bg-white px-3.5 py-3 text-sm font-medium text-ink shadow-sm outline-none transition-colors placeholder:text-muted focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
  const labelClass =
    "mb-2 block text-[11px] font-black uppercase tracking-[0.14em] text-muted";

  return (
    <form
      onSubmit={submit}
      className="mt-6 rounded-3xl border border-border bg-white/95 p-4 shadow-dropdown backdrop-blur sm:p-5"
    >
      <div className="grid gap-3 xs:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
        <div className="relative xs:col-span-2 lg:col-span-1">
          <label htmlFor="home-location" className={labelClass}>
            Where do you want to live?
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
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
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
            Monthly budget
          </label>
          <select
            id="home-budget"
            value={rent}
            onChange={(event) => setRent(event.target.value)}
            className={fieldClass}
          >
            <option value="">Any budget</option>
            {RENT_BANDS.map((band) => (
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
            Search homes
          </button>
          <button type="button" onClick={clear} className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-border-strong bg-white px-4 text-sm font-bold text-secondary transition-colors hover:bg-surface-muted">
            Clear
          </button>
        </div>
      </div>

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
