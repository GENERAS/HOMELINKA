"use client";

import { useEffect, useState } from "react";

export const SAVED_KEY = "inzu_saved";

export type SavedListing = {
  id: string;
  title: string;
  rentRwf: number;
  area: string;
  image?: string;
  depositMonths?: number;
  advancePaymentMonths?: number;
  propertyType?: string;
  accommodationMode?: string;
  nightlyRateRwf?: number | null;
  weeklyRateRwf?: number | null;
  status?: string;
};

export function readSaved(): SavedListing[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const items = raw ? JSON.parse(raw) : [];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function writeLocal(listing: SavedListing, save: boolean) {
  const current = readSaved();
  const exists = current.some((item) => item.id === listing.id);
  if (save && !exists) {
    localStorage.setItem(
      SAVED_KEY,
      JSON.stringify([listing, ...current].slice(0, 60)),
    );
  } else if (!save && exists) {
    localStorage.setItem(
      SAVED_KEY,
      JSON.stringify(current.filter((item) => item.id !== listing.id)),
    );
  }
}

export function SaveButton({ listing }: { listing: SavedListing }) {
  const [saved, setSaved] = useState(false);
  const [serverMode, setServerMode] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/renter/saved?listingId=${encodeURIComponent(listing.id)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!active) return;
        if (response.ok) {
          const data = (await response.json()) as {
            authenticated?: boolean;
            saved?: boolean;
          };
          if (data.authenticated && active) {
            setServerMode(true);
            setSaved(Boolean(data.saved));
            return;
          }
        }
        setSaved(readSaved().some((item) => item.id === listing.id));
      })
      .catch(() => {
        if (active) {
          setSaved(readSaved().some((item) => item.id === listing.id));
        }
      });
    return () => {
      active = false;
    };
  }, [listing.id]);

  async function toggle() {
    if (pending) return;
    const next = !saved;
    setPending(true);
    setSaved(next);

    if (!serverMode) {
      writeLocal(listing, next);
      setPending(false);
      return;
    }

    try {
      const response = next
        ? await fetch("/api/renter/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ listingId: listing.id }),
          })
        : await fetch(
            `/api/renter/saved?listingId=${encodeURIComponent(listing.id)}`,
            { method: "DELETE" },
          );
      if (response.status === 401) {
        setServerMode(false);
        writeLocal(listing, next);
      } else if (!response.ok) {
        setSaved(!next);
      }
    } catch {
      setSaved(!next);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved rooms" : "Save this room"}
      className={
        "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold shadow-sm transition-colors disabled:opacity-60 " +
        (saved
          ? "bg-coral-500 text-white hover:bg-coral-600"
          : "bg-white/95 text-secondary hover:bg-white  ")
      }
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
      </svg>
      {saved ? "Saved" : "Save"}
    </button>
  );
}
