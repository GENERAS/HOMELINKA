"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

type BulkAction = "confirm" | "rented";

export function BulkSelection({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<BulkAction | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const onChange = () => {
      const checked = element.querySelectorAll<HTMLInputElement>(
        "input[data-bulk-listing]:checked",
      );
      setSelected(Array.from(checked, (input) => input.value));
    };
    element.addEventListener("change", onChange);
    return () => element.removeEventListener("change", onChange);
  }, []);

  function clearSelection() {
    containerRef.current
      ?.querySelectorAll<HTMLInputElement>("input[data-bulk-listing]")
      .forEach((input) => {
        input.checked = false;
      });
    setSelected([]);
  }

  async function apply(action: BulkAction) {
    if (selected.length === 0) return;
    const label = action === "confirm" ? "confirm availability for" : "mark as rented";
    if (!window.confirm(`Bulk update: ${label} ${selected.length} selected ${selected.length === 1 ? "property" : "properties"}?`)) {
      return;
    }
    setBusy(action);
    setMessage(null);
    let updated = 0;
    let failed = 0;
    for (const listingId of selected) {
      try {
        const response = await fetch("/api/landlord/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listingId, action }),
        });
        if (response.ok) updated += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    }
    setBusy(null);
    setMessage(
      `${updated} ${updated === 1 ? "property" : "properties"} updated${
        failed > 0 ? ` · ${failed} could not be updated` : ""
      }.`,
    );
    clearSelection();
    router.refresh();
  }

  return (
    <div ref={containerRef} className="space-y-3">
      {message && selected.length === 0 && (
        <p
          role="status"
          className="rounded-lg border border-[#CDE7E3] bg-[#E8F5F2] px-3 py-2 text-xs font-semibold text-[#05584F]"
        >
          {message}
        </p>
      )}
      {children}
      {selected.length > 0 && (
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-[#26332F]/10 bg-[#26332F] px-3 py-2.5 text-white shadow-lg">
          <span className="text-xs font-semibold">
            {selected.length} selected
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void apply("confirm")}
              disabled={busy !== null}
              className="min-h-9 rounded-lg bg-white px-3 text-xs font-bold text-[#05584F] disabled:opacity-60"
            >
              {busy === "confirm" ? "Updating..." : "Confirm available"}
            </button>
            <button
              type="button"
              onClick={() => void apply("rented")}
              disabled={busy !== null}
              className="min-h-9 rounded-lg border border-white/30 px-3 text-xs font-bold text-white disabled:opacity-60"
            >
              {busy === "rented" ? "Updating..." : "Mark rented"}
            </button>
            <button
              type="button"
              onClick={clearSelection}
              disabled={busy !== null}
              className="min-h-9 rounded-lg px-2 text-xs font-semibold text-white/70 hover:text-white disabled:opacity-60"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
