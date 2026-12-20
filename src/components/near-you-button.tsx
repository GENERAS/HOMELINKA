"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Cached = { lat: number; lng: number; locality?: string };

function cachedLocation(): Cached | null {
  try {
    const raw = localStorage.getItem("inzu_last_location");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Cached;
    if (Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function NearYouButton({
  appearance = "default",
}: {
  appearance?: "default" | "inline";
} = {}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function go(lat: number, lng: number, locality?: string) {
    const params = new URLSearchParams({
      lat: lat.toFixed(5),
      lng: lng.toFixed(5),
    });
    if (locality) params.set("locality", locality);
    localStorage.setItem(
      "inzu_last_location",
      JSON.stringify({ lat, lng, locality }),
    );
    router.push(`/?${params.toString()}`);
  }

  function locate() {
    if (!navigator.geolocation) {
      setMessage("Location is not available on this device.");
      return;
    }
    setBusy(true);
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let locality: string | undefined;
        try {
          const res = await fetch(
            `/api/locations/reverse?lat=${lat.toFixed(5)}&lng=${lng.toFixed(5)}`,
          );
          if (res.ok) {
            const data = (await res.json()) as { locality?: string | null };
            locality = data.locality ?? undefined;
          }
        } catch {
          locality = undefined;
        }
        go(lat, lng, locality);
      },
      () => {
        const cached = cachedLocation();
        if (cached) {
          go(cached.lat, cached.lng, cached.locality);
          return;
        }
        setBusy(false);
        setMessage("Location permission denied. Pick your area instead.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={locate}
        disabled={busy}
        className={
          appearance === "inline"
            ? "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline disabled:opacity-60 "
            : "min-h-11 w-full rounded-xl border border-brand-500 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-100 disabled:opacity-60   "
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        {busy ? "Finding rooms near you..." : "Use my current location"}
      </button>
      {message && (
        <p className="mt-1 text-xs text-muted" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
