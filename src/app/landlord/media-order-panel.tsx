"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { optimizedCloudinaryUrl } from "@/lib/property-details";

type Photo = { id: string; secureUrl: string };

export function MediaOrderPanel({
  listingId,
  photos,
}: {
  listingId: string;
  photos: Photo[];
}) {
  const router = useRouter();
  const [order, setOrder] = useState<Photo[]>(photos);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    setOrder((current) => {
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  function makeCover(index: number) {
    setOrder((current) => {
      if (index <= 0 || index >= current.length) return current;
      const copy = [...current];
      const [photo] = copy.splice(index, 1);
      copy.unshift(photo);
      return copy;
    });
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/landlord/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, mediaIds: order.map((item) => item.id) }),
      });
      if (!res.ok) {
        setError("Could not save photo order.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while saving photo order.");
    } finally {
      setBusy(false);
    }
  }

  const changed = order.some((item, index) => item.id !== photos[index]?.id);

  return (
    <div className="space-y-2">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {order.map((photo, index) => (
          <div
            key={photo.id}
            className="w-56 shrink-0 overflow-hidden rounded-xl border border-[#E5EAE7] bg-white"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={optimizedCloudinaryUrl(photo.secureUrl, { width: 480 })}
              alt=""
              className="h-36 w-full object-cover"
            />
            <div className="flex flex-wrap items-center gap-1 p-1.5">
              <span className="mr-auto text-xs font-semibold text-[#78847F]">
                {index === 0 ? "Cover" : `#${index + 1}`}
              </span>
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={busy || index === 0}
                className="min-h-7 rounded border border-[#E5EAE7] px-1.5 text-xs disabled:opacity-40"
              >
                Left
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={busy || index === order.length - 1}
                className="min-h-7 rounded border border-[#E5EAE7] px-1.5 text-xs disabled:opacity-40"
              >
                Right
              </button>
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => makeCover(index)}
                  disabled={busy}
                  className="min-h-7 rounded border border-[#E5EAE7] px-1.5 text-xs"
                >
                  Cover
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {changed && (
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
        >
          {busy ? "Saving order…" : "Save photo order & cover"}
        </button>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
