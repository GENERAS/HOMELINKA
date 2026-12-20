"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatDate, formatRelative } from "@/lib/renter";

import { Badge, Card, EmptyState, inputClass } from "../ui";

export type SavedSearchItem = {
  id: string;
  name: string;
  filters: string;
  alertsEnabled: boolean;
  frequency: string;
  createdAt: string;
  lastNotifiedAt: string | null;
};

export type RecentSearchItem = {
  id: string;
  label: string;
  query: string;
  resultCount: number;
  createdAt: string;
};

function filtersFor(item: SavedSearchItem): string {
  try {
    const parsed = JSON.parse(item.filters) as Record<string, unknown>;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string" && value) params.set(key, value);
    }
    return params.toString();
  } catch {
    return "";
  }
}

export function SearchesManager({
  saved,
  recent,
}: {
  saved: SavedSearchItem[];
  recent: RecentSearchItem[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(
    key: string,
    request: () => Promise<Response>,
    message: string,
  ) {
    setBusy(key);
    setError(null);
    try {
      const response = await request();
      if (!response.ok) {
        setError(message);
        return;
      }
      router.refresh();
    } catch {
      setError(message);
    } finally {
      setBusy(null);
    }
  }

  async function toggleAlerts(item: SavedSearchItem) {
    await run(
      `alerts-${item.id}`,
      () =>
        fetch("/api/renter/searches", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: item.id,
            alertsEnabled: !item.alertsEnabled,
          }),
        }),
      "Could not update alerts for this search.",
    );
  }

  async function changeFrequency(item: SavedSearchItem, frequency: string) {
    await run(
      `frequency-${item.id}`,
      () =>
        fetch("/api/renter/searches", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: item.id, frequency }),
        }),
      "Could not update the alert frequency.",
    );
  }

  async function remove(item: SavedSearchItem) {
    await run(
      `remove-${item.id}`,
      () =>
        fetch(`/api/renter/searches?id=${encodeURIComponent(item.id)}`, {
          method: "DELETE",
        }),
      "Could not delete this search.",
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <p className="rounded-xl bg-[#FDECE8] px-3 py-2 text-xs font-semibold text-[#B83824]">
          {error}
        </p>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-black text-[#26332F]">Saved searches</h2>
          <Link
            href="/renter/find"
            className="text-xs font-bold text-[#087E73] hover:underline"
          >
            New search
          </Link>
        </div>
        {saved.length === 0 ? (
          <EmptyState
            title="No saved searches"
            description="Run a search on Find Properties and save it to get alerts when matching homes are listed."
            actionHref="/renter/find"
            actionLabel="Start a search"
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {saved.map((item) => {
              const query = filtersFor(item);
              return (
                <Card key={item.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-[#26332F]">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#78847F]">
                        Saved {formatDate(item.createdAt)}
                      </p>
                    </div>
                    <Badge tone={item.alertsEnabled ? "teal" : "gray"}>
                      {item.alertsEnabled ? "Alerts on" : "Alerts off"}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Link
                      href={query ? `/renter/find?${query}` : "/renter/find"}
                      className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
                    >
                      Run search
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleAlerts(item)}
                      disabled={busy === `alerts-${item.id}`}
                      className="min-h-9 rounded-lg border border-[#D9E2DD] px-3 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
                    >
                      {item.alertsEnabled ? "Turn off alerts" : "Turn on alerts"}
                    </button>
                    <select
                      value={item.frequency}
                      onChange={(event) =>
                        changeFrequency(item, event.target.value)
                      }
                      className={inputClass + " max-w-32 min-h-9 text-[11px]"}
                      aria-label="Alert frequency"
                    >
                      <option value="instant">Instant</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      disabled={busy === `remove-${item.id}`}
                      className="ml-auto min-h-9 rounded-lg px-2 text-xs font-bold text-[#B83824] hover:bg-[#FDECE8]"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="mt-2 text-[10px] text-[#9AA5A0]">
                    {item.lastNotifiedAt
                      ? `Last alert ${formatRelative(item.lastNotifiedAt)}`
                      : "No alerts sent yet"}
                  </p>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-black text-[#26332F]">
          Recent searches
        </h2>
        {recent.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#D9E2DD] bg-white px-4 py-6 text-sm text-[#78847F]">
            Your searches will appear here after you browse with filters.
          </p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white">
            <ul className="divide-y divide-[#F1F4F2]">
              {recent.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <Link
                      href={item.query ? `/renter/find?${item.query}` : "/renter/find"}
                      className="block truncate text-xs font-bold text-[#26332F] hover:text-[#087E73]"
                    >
                      {item.label}
                    </Link>
                    <p className="text-[10px] text-[#9AA5A0]">
                      {item.resultCount} result{item.resultCount === 1 ? "" : "s"} ·{" "}
                      {formatRelative(item.createdAt)}
                    </p>
                  </div>
                  <Link
                    href={item.query ? `/renter/find?${item.query}` : "/renter/find"}
                    className="rounded-lg border border-[#D9E2DD] px-2.5 py-1.5 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
                  >
                    Run again
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
