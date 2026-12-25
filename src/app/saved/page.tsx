"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import {
  SAVED_KEY,
  readSaved,
  type SavedListing,
} from "@/components/save-button";
import { SiteHeader } from "@/components/site-header";
import {
  RECENT_KEY,
  type RecentListing,
} from "@/components/view-tracker";
import { propertyTypeLabel } from "@/lib/listings";

function formatRwf(amount: number): string {
  return `${amount.toLocaleString("en-US")} RWF`;
}

function statusLabel(status: string | undefined): string {
  if (!status) return "Check listing";
  if (status === "available") return "Available";
  if (status === "rented") return "Rented";
  if (status === "under_review") return "Under review";
  if (status === "expired") return "Needs reconfirmation";
  return status;
}

function loadRecent(): RecentListing[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const items = raw ? JSON.parse(raw) : [];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export default function SavedPage() {
  const [saved, setSaved] = useState<SavedListing[]>([]);
  const [recent, setRecent] = useState<RecentListing[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      setSaved(readSaved());
      setRecent(loadRecent());
    });
  }, []);

  function removeSaved(id: string) {
    const next = saved.filter((item) => item.id !== id);
    setSaved(next);
    setCompareIds((current) => current.filter((item) => item !== id));
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  }

  function toggleCompare(id: string) {
    setCompareIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 4) return current;
      return [...current, id];
    });
  }

  const compared = compareIds
    .map((id) => saved.find((item) => item.id === id))
    .filter((item): item is SavedListing => Boolean(item));

  function removeRecent(id: string) {
    const next = recent.filter((item) => item.id !== id);
    setRecent(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 xl:px-8">
        <h1 className="text-xl font-bold text-ink ">
          Saved & recently viewed
        </h1>
        <p className="mt-1 text-sm text-muted">
          Stored privately on this device. No account needed.
        </p>

        <section className="mt-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
              Saved rooms ({saved.length})
            </h2>
            {saved.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSaved([]);
                  setCompareIds([]);
                  localStorage.removeItem(SAVED_KEY);
                }}
                className="inline-flex min-h-11 items-center text-xs font-semibold text-muted underline"
              >
                Clear all
              </button>
            )}
          </div>
          {saved.length === 0 ? (
            <p className="mt-2 rounded-xl border border-dashed border-border-strong p-5 text-center text-sm text-muted ">
              Tap Save on any listing to keep it here.
            </p>
          ) : (
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {saved.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-white p-2  "
                >
                  <label className="flex h-11 w-7 shrink-0 items-center justify-center">
                    <input
                      type="checkbox"
                      checked={compareIds.includes(item.id)}
                      onChange={() => toggleCompare(item.id)}
                      disabled={
                        compareIds.length >= 4 &&
                        !compareIds.includes(item.id)
                      }
                      aria-label={`Compare ${item.title}`}
                      className="h-4 w-4"
                    />
                  </label>
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-muted ">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/listings/${item.id}`}
                      className="flex min-h-11 items-center text-sm font-semibold text-ink hover:underline "
                    >
                      <span className="truncate">{item.title}</span>
                    </Link>
                    <p className="truncate text-xs text-muted">{item.area}</p>
                    <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-brand-600 ">
                      {(() => {
                        const short = item.accommodationMode === "short_stay" || (item.accommodationMode === "both" && item.nightlyRateRwf != null);
                        const price = short ? (item.nightlyRateRwf ?? item.rentRwf) : item.rentRwf;
                        return <>{formatRwf(price)} / {short ? "night" : "month"}<AccommodationBadge mode={item.accommodationMode ?? "long_term"} /></>;
                      })()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSaved(item.id)}
                    className="min-h-11 shrink-0 rounded-lg border border-border-strong px-2 py-1 text-xs font-semibold text-secondary  "
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {compared.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
                Compare ({compared.length}/4)
              </h2>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="inline-flex min-h-11 items-center text-xs font-semibold text-muted underline"
              >
                Clear comparison
              </button>
            </div>
            <div className="mt-2 overflow-x-auto rounded-xl border border-border ">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="bg-surface-muted text-muted ">
                  <tr>
                    <th className="p-2 font-semibold">Field</th>
                    {compared.map((item) => (
                      <th key={item.id} className="p-2 font-semibold">
                        <Link
                          href={`/listings/${item.id}`}
                          className="text-ink hover:underline "
                        >
                          {item.title}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border ">
                  <tr>
                    <td className="p-2 text-muted">Rent</td>
                    {compared.map((item) => (
                      <td key={item.id} className="p-2 font-semibold">
                        {formatRwf(item.rentRwf)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2 text-muted">Deposit</td>
                    {compared.map((item) => (
                      <td key={item.id} className="p-2">
                        {item.depositMonths != null
                          ? `${item.depositMonths} month(s)`
                          : "Not saved"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2 text-muted">Advance</td>
                    {compared.map((item) => (
                      <td key={item.id} className="p-2">
                        {item.advancePaymentMonths != null
                          ? `${item.advancePaymentMonths} month(s)`
                          : "Not saved"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2 text-muted">Type</td>
                    {compared.map((item) => (
                      <td key={item.id} className="p-2 capitalize">
                        {item.propertyType
                          ? propertyTypeLabel(item.propertyType)
                          : "Not saved"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2 text-muted">Area</td>
                    {compared.map((item) => (
                      <td key={item.id} className="p-2">
                        {item.area}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2 text-muted">Status</td>
                    {compared.map((item) => (
                      <td key={item.id} className="p-2">
                        {statusLabel(item.status)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-xs text-muted">
              Saved details can be stale. Open a listing to confirm current
              availability.
            </p>
          </section>
        )}

        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
              Recently viewed ({recent.length})
            </h2>
            {recent.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRecent([]);
                  localStorage.removeItem(RECENT_KEY);
                }}
                className="inline-flex min-h-11 items-center text-xs font-semibold text-muted underline"
              >
                Clear all
              </button>
            )}
          </div>
          {recent.length === 0 ? (
            <p className="mt-2 rounded-xl border border-dashed border-border-strong p-5 text-center text-sm text-muted ">
              Rooms you open will appear here.
            </p>
          ) : (
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {recent.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-white p-2  "
                >
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-muted ">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/listings/${item.id}`}
                      className="flex min-h-11 items-center text-sm font-semibold text-ink hover:underline "
                    >
                      <span className="truncate">{item.title}</span>
                    </Link>
                    <p className="truncate text-xs text-muted">{item.area}</p>
                    <p className="text-xs text-muted">
                      {new Date(item.viewedAt).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRecent(item.id)}
                    className="min-h-11 shrink-0 rounded-lg border border-border-strong px-2 py-1 text-xs font-semibold text-secondary  "
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
