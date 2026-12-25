"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  browsingLabel,
  MARKET_COOKIE,
  type BrowsingMode,
} from "@/lib/short-stay";

const MODES: BrowsingMode[] = ["long_term", "short_stay"];

function writeMarketCookie(next: BrowsingMode) {
  if (typeof document === "undefined") return;
  document.cookie = `${MARKET_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
}

export function MarketSwitcher({
  initialMode = "long_term",
  compact = false,
}: {
  initialMode?: BrowsingMode;
  compact?: boolean;
}) {
  const router = useRouter();
  const [override, setOverride] = useState<BrowsingMode | null>(null);
  const mode = override ?? initialMode;

  function select(next: BrowsingMode) {
    if (next === mode) return;
    writeMarketCookie(next);
    setOverride(next);
    if (window.location.pathname === "/") {
      const params = new URLSearchParams(window.location.search);
      if (next === "short_stay") params.set("mode", "short_stay");
      else params.delete("mode");
      const query = params.toString();
      router.replace(query ? `/?${query}` : "/");
    } else {
      router.refresh();
    }
  }

  return (
    <div
      role="group"
      aria-label="Choose accommodation type"
      className={
        compact
          ? "inline-flex items-center gap-1 rounded-xl border border-border bg-surface-muted p-1"
          : "inline-flex w-full items-center gap-1 rounded-2xl border border-border bg-surface-muted p-1.5 sm:w-auto"
      }
    >
      {MODES.map((option) => {
        const active = mode === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => select(option)}
            className={
              "inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-bold transition-all " +
              (compact ? "sm:flex-none " : "") +
              (active
                ? "bg-brand-600 text-white shadow-sm"
                : "text-secondary hover:bg-white hover:text-brand-700")
            }
          >
            {option === "short_stay" && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4" aria-hidden="true"><path d="M3 20h18M5 20V8l7-4 7 4v12M9 20v-6h6v6M9 11h.01M15 11h.01" /></svg>
            )}
            {option === "long_term" && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5M5 9.5V20h14V9.5M9 20v-6h6v6" /></svg>
            )}
            {browsingLabel(option)}
          </button>
        );
      })}
    </div>
  );
}
