"use client";

import { useEffect } from "react";

export function SearchTracker({
  filters,
  resultCount,
}: {
  filters: {
    q: string;
    landmark?: string;
    province: number | null;
    district: number | null;
    sector: string | null;
    cell: number | null;
    village: number | null;
    propertyType: string | null;
    minRent: number | null;
    maxRent: number | null;
    bedrooms?: number | null;
    bathrooms?: number | null;
    furnished?: boolean | null;
    verified?: boolean | null;
  };
  resultCount: number;
}) {
  const bodyKey = JSON.stringify({
    q: filters.q,
    landmark: filters.landmark ?? "",
    provinceCode: filters.province,
    districtCode: filters.district,
    sectorCode: filters.sector,
    cellCode: filters.cell,
    villageCode: filters.village,
    propertyType: filters.propertyType,
    minRent: filters.minRent,
    maxRent: filters.maxRent,
    bedrooms: filters.bedrooms ?? null,
    bathrooms: filters.bathrooms ?? null,
    furnished: filters.furnished ?? null,
    verified: filters.verified ?? null,
    resultCount,
  });

  useEffect(() => {
    const body = JSON.parse(bodyKey) as Record<string, unknown>;
    const hasSearch = Boolean(
      body.q ||
        body.landmark ||
        body.provinceCode != null ||
        body.districtCode != null ||
        body.sectorCode ||
        body.propertyType ||
        body.minRent != null ||
        body.maxRent != null ||
        body.bedrooms != null ||
        body.bathrooms != null ||
        body.furnished ||
        body.verified,
    );
    if (!hasSearch) return;

    const timer = window.setTimeout(() => {
      const key = "inzu_search_events_seen";
      try {
        const seen = JSON.parse(sessionStorage.getItem(key) ?? "{}") as Record<string, number>;
        const now = Date.now();
        const entries = Object.fromEntries(
          Object.entries(seen).filter(([, at]) => now - at < 5 * 60_000),
        ) as Record<string, number>;
        const digest = bodyKey.length + ":" + bodyKey.slice(0, 160);
        if (entries[digest]) return;
        entries[digest] = now;
        sessionStorage.setItem(key, JSON.stringify(entries));
      } catch {
        return;
      }
      fetch("/api/search-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: bodyKey,
        keepalive: true,
      }).catch(() => {});
    }, 700);

    return () => window.clearTimeout(timer);
  }, [bodyKey]);

  return null;
}
