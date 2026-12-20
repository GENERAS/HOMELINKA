"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type CachedLocation = {
  lat: number;
  lng: number;
  locality?: string;
};

function readCached(): CachedLocation | null {
  try {
    const raw = localStorage.getItem("inzu_last_location");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedLocation;
    if (
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng) &&
      parsed.lat >= -3.1 &&
      parsed.lat <= -0.9 &&
      parsed.lng >= 28.8 &&
      parsed.lng <= 30.9
    ) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function HomeGeolocation({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const started = useRef(false);
  const [status, setStatus] = useState<"idle" | "locating" | "denied">("idle");

  useEffect(() => {
    if (!enabled || started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    if (params.get("lat") && params.get("lng")) return;
    if (sessionStorage.getItem("inzu_geo_attempted")) return;
    sessionStorage.setItem("inzu_geo_attempted", "1");

    function go(lat: number, lng: number, locality?: string) {
      const next = new URLSearchParams({
        lat: lat.toFixed(5),
        lng: lng.toFixed(5),
      });
      if (locality) next.set("locality", locality);
      router.replace(`/?${next.toString()}`);
    }

    if (!navigator.geolocation) {
      const cached = readCached();
      if (cached) go(cached.lat, cached.lng, cached.locality);
      return;
    }

    queueMicrotask(() => setStatus("locating"));
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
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
        localStorage.setItem(
          "inzu_last_location",
          JSON.stringify({ lat, lng, locality }),
        );
        go(lat, lng, locality);
      },
      () => {
        setStatus("denied");
        const cached = readCached();
        if (cached) go(cached.lat, cached.lng, cached.locality);
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 10 * 60 * 1000,
      },
    );
  }, [enabled, router]);

  if (status === "locating") {
    return (
      <div className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700  ">
        Finding rooms near you…
      </div>
    );
  }

  if (status === "denied") {
    return (
      <div className="rounded-xl bg-surface-muted px-3 py-2 text-xs text-secondary  ">
        Location is unavailable. Browse popular destinations below or use
        “Use my location” to try again.
      </div>
    );
  }

  return null;
}
