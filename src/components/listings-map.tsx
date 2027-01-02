"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";

import { isValidRwandaCoordinates } from "@/lib/geo";
import { displayPrice, type BrowsingMode } from "@/lib/short-stay";

export type MapListing = {
  id: string;
  title: string;
  rentRwf: number;
  nightlyRateRwf?: number | null;
  accommodationMode?: unknown;
  latitude: number;
  longitude: number;
  sectorName: string;
  districtName: string;
  propertyType: string;
};

const rentFormat = new Intl.NumberFormat("en-RW");

export function ListingsMap({
  listings,
  mode = "long_term",
}: {
  listings: MapListing[];
  mode?: BrowsingMode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const mappable = useMemo(
    () =>
      listings.filter((item) =>
        isValidRwandaCoordinates(item.latitude, item.longitude),
      ),
    [listings],
  );

  useEffect(() => {
    let cancelled = false;
    let map: LeafletMap | null = null;

    void (async () => {
      try {
        const L = await import("leaflet");
        if (cancelled || !containerRef.current) return;

        map = L.map(containerRef.current, {
          scrollWheelZoom: false,
          zoomControl: true,
        });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(map);
        map.attributionControl.setPrefix(false);

        const markers = mappable.map((item) => {
          const marker = L.circleMarker([item.latitude, item.longitude], {
            radius: 9,
            weight: 2,
            color: "#047857",
            fillColor: "#087e73",
            fillOpacity: 0.85,
          });

          const popup = document.createElement("div");
          const title = document.createElement("a");
          title.href = `/listings/${item.id}`;
          title.className = "font-semibold text-brand-600 underline";
          title.textContent = item.title;

          const meta = document.createElement("p");
          meta.className = "mt-1 text-xs text-secondary";
          const price = displayPrice(item, mode);
          meta.textContent = `${item.sectorName}, ${item.districtName} - ${rentFormat.format(price.amount)} RWF / ${price.unit} · ${mode === "short_stay" ? "Short stay" : "Monthly"}`;

          popup.append(title, meta);
          marker.bindPopup(popup);
          marker.bindTooltip(`${rentFormat.format(price.amount)} RWF / ${price.unit}`, {
            direction: "top",
            offset: [0, -6],
          });
          return marker;
        });

        if (markers.length > 0) {
          const group = L.featureGroup(markers).addTo(map);
          map.fitBounds(group.getBounds().pad(0.2), { maxZoom: 14 });
        } else {
          map.setView([-1.944, 30.061], 11);
        }

        window.setTimeout(() => map?.invalidateSize(), 50);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      map?.remove();
      map = null;
    };
  }, [mappable, mode]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        role="region"
        aria-label="Map of available rooms"
        className="h-[65vh] min-h-[340px] w-full rounded-2xl border border-border bg-surface-muted  "
      />
      <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-secondary shadow  ">
        {mappable.length} available {mappable.length === 1 ? (mode === "short_stay" ? "stay" : "room") : (mode === "short_stay" ? "stays" : "rooms")}
      </div>
      {failed && (
        <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800  ">
          The map could not load. Use the room links below instead.
        </p>
      )}
    </div>
  );
}
