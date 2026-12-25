"use client";

import { useEffect } from "react";

export const RECENT_KEY = "inzu_recently_viewed";

export type RecentListing = {
  id: string;
  title: string;
  rentRwf: number;
  nightlyRateRwf?: number | null;
  accommodationMode?: string;
  area: string;
  image?: string;
  viewedAt: number;
};

export function ViewTracker({
  listing,
}: {
  listing: RecentListing;
}) {
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      const items: RecentListing[] = raw ? JSON.parse(raw) : [];
      const next = [
        { ...listing, viewedAt: Date.now() },
        ...items.filter((item) => item.id !== listing.id),
      ].slice(0, 12);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // Storage may be unavailable; viewing still works.
    }

    fetch(`/api/listings/${listing.id}/view`, {
      method: "POST",
      keepalive: true,
    }).catch(() => {});
  }, [listing]);

  return null;
}
