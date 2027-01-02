"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

export type PropertyView = "grid" | "list";

const VIEW_KEY = "inzu_property_view";

export function PropertyViewToggle({
  view,
  featured = false,
}: {
  view: PropertyView;
  featured?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.has("view")) return;
    try {
      const saved = localStorage.getItem(VIEW_KEY);
      if (saved === "list" && view !== "list") {
        const next = new URLSearchParams(searchParams.toString());
        next.set("view", "list");
        router.replace(`${pathname}?${next.toString()}`, { scroll: false });
      }
    } catch {
      return;
    }
  }, [pathname, router, searchParams, view]);

  function update(patch: { view?: PropertyView; featured?: boolean }) {
    const next = new URLSearchParams(searchParams.toString());
    if (patch.view) {
      next.set("view", patch.view);
      try {
        localStorage.setItem(VIEW_KEY, patch.view);
      } catch {
        return;
      }
    }
    if (patch.featured != null) {
      if (patch.featured) next.set("featured", "1");
      else next.delete("featured");
    }
    const query = next.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={featured}
        onClick={() => update({ featured: !featured })}
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
          featured
            ? "border-brand-500 bg-brand-50 text-brand-700"
            : "border-border-strong bg-white text-secondary hover:bg-surface-muted"
        }`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9L12 2.5Z" />
        </svg>
        Featured only
      </button>
      <div
        role="group"
        aria-label="Property view"
        className="inline-flex min-h-10 items-center rounded-xl border border-border-strong bg-white p-0.5"
      >
        <button
          type="button"
          aria-pressed={view === "grid"}
          onClick={() => update({ view: "grid" })}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
            view === "grid" ? "bg-brand-600 text-white" : "text-secondary hover:bg-surface-muted"
          }`}
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
            <rect x="2.5" y="2.5" width="6" height="6" rx="1.2" />
            <rect x="11.5" y="2.5" width="6" height="6" rx="1.2" />
            <rect x="2.5" y="11.5" width="6" height="6" rx="1.2" />
            <rect x="11.5" y="11.5" width="6" height="6" rx="1.2" />
          </svg>
          Grid
        </button>
        <button
          type="button"
          aria-pressed={view === "list"}
          onClick={() => update({ view: "list" })}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
            view === "list" ? "bg-brand-600 text-white" : "text-secondary hover:bg-surface-muted"
          }`}
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
            <path d="M3 5h14M3 10h14M3 15h14" />
          </svg>
          List
        </button>
      </div>
    </div>
  );
}
