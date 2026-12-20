"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  ACTIVITY_STAGES,
  activityStageLabel,
  formatDate,
} from "@/lib/renter";

import { Badge, Card, EmptyState, buttonClass, inputClass } from "../ui";

export type ActivityItem = {
  id: string;
  listingId: string | null;
  title: string;
  stage: string;
  note: string | null;
  viewingAt: string | null;
  reminderAt: string | null;
  decision: string | null;
  updatedAt: string;
  events: { id: string; stage: string; note: string | null; createdAt: string }[];
};

export type Candidate = { id: string; title: string };

function toInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function ActivityManager({
  items,
  candidates,
}: {
  items: ActivityItem[];
  candidates: Candidate[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newListing, setNewListing] = useState(candidates[0]?.id ?? "");
  const [newStage, setNewStage] = useState("interested");
  const [drafts, setDrafts] = useState(() =>
    Object.fromEntries(
      items.map((item) => [
        item.id,
        {
          stage: item.stage,
          note: item.note ?? "",
          viewingAt: toInput(item.viewingAt),
          reminderAt: toInput(item.reminderAt),
        },
      ]),
    ),
  );

  const trackedIds = new Set(items.map((item) => item.listingId).filter(Boolean));
  const available = candidates.filter((item) => !trackedIds.has(item.id));

  function updateDraft(id: string, patch: Record<string, string>) {
    setDrafts((current) => ({
      ...current,
      [id]: { ...current[id], ...patch },
    }));
  }

  async function add() {
    if (!newListing) return;
    setBusy("add");
    setError(null);
    try {
      const response = await fetch("/api/renter/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: newListing, stage: newStage }),
      });
      if (!response.ok) {
        setError("Could not add this property to your journey.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not add this property to your journey.");
    } finally {
      setBusy(null);
    }
  }

  async function save(item: ActivityItem) {
    const draft = drafts[item.id];
    if (!draft) return;
    setBusy(item.id);
    setError(null);
    try {
      const response = await fetch("/api/renter/activity", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          stage: draft.stage,
          note: draft.note,
          viewingAt: draft.viewingAt || null,
          reminderAt: draft.reminderAt || null,
        }),
      });
      if (!response.ok) {
        setError("Could not update this activity.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not update this activity.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(item: ActivityItem) {
    setBusy(`remove-${item.id}`);
    setError(null);
    try {
      const response = await fetch(
        `/api/renter/activity?id=${encodeURIComponent(item.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setError("Could not remove this activity.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not remove this activity.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <p className="text-xs font-black text-[#26332F]">
          Add a property to your journey
        </p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <select
            value={newListing}
            onChange={(event) => setNewListing(event.target.value)}
            className={inputClass}
            aria-label="Property"
          >
            {available.length === 0 ? (
              <option value="">All saved or unlocked homes are already tracked</option>
            ) : (
              available.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))
            )}
          </select>
          <select
            value={newStage}
            onChange={(event) => setNewStage(event.target.value)}
            className={inputClass + " sm:max-w-48"}
            aria-label="Stage"
          >
            {ACTIVITY_STAGES.map((stage) => (
              <option key={stage.value} value={stage.value}>
                {stage.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={add}
            disabled={!newListing || busy === "add"}
            className={buttonClass}
          >
            Add
          </button>
        </div>
        {available.length === 0 && (
          <p className="mt-2 text-[11px] text-[#9AA5A0]">
            Save or unlock a home first, then track it here.{" "}
            <Link href="/renter/find" className="font-bold text-[#087E73]">
              Find properties
            </Link>
          </p>
        )}
      </Card>

      {error && (
        <p className="rounded-xl bg-[#FDECE8] px-3 py-2 text-xs font-semibold text-[#B83824]">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="Nothing in your journey yet"
          description="Track interest, viewing appointments, applications and decisions in one place."
          actionHref="/renter/find"
          actionLabel="Find homes"
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const draft = drafts[item.id];
            if (!draft) return null;
            return (
              <Card key={item.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    {item.listingId ? (
                      <Link
                        href={`/listings/${item.listingId}`}
                        className="block truncate text-sm font-black text-[#26332F] hover:text-[#087E73]"
                      >
                        {item.title}
                      </Link>
                    ) : (
                      <p className="truncate text-sm font-black text-[#26332F]">
                        {item.title}
                      </p>
                    )}
                    <p className="text-[11px] text-[#78847F]">
                      Updated {formatDate(item.updatedAt)}
                    </p>
                  </div>
                  <Badge tone="teal">{activityStageLabel(item.stage)}</Badge>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="block">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#9AA5A0]">
                      Stage
                    </span>
                    <select
                      value={draft.stage}
                      onChange={(event) =>
                        updateDraft(item.id, { stage: event.target.value })
                      }
                      className={inputClass}
                    >
                      {ACTIVITY_STAGES.map((stage) => (
                        <option key={stage.value} value={stage.value}>
                          {stage.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#9AA5A0]">
                      Viewing date
                    </span>
                    <input
                      type="datetime-local"
                      value={draft.viewingAt}
                      onChange={(event) =>
                        updateDraft(item.id, { viewingAt: event.target.value })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#9AA5A0]">
                      Reminder
                    </span>
                    <input
                      type="datetime-local"
                      value={draft.reminderAt}
                      onChange={(event) =>
                        updateDraft(item.id, { reminderAt: event.target.value })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#9AA5A0]">
                      Private note
                    </span>
                    <input
                      value={draft.note}
                      onChange={(event) =>
                        updateDraft(item.id, { note: event.target.value })
                      }
                      maxLength={2000}
                      placeholder="What did you think?"
                      className={inputClass}
                    />
                  </label>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => save(item)}
                    disabled={busy === item.id}
                    className={buttonClass}
                  >
                    {busy === item.id ? "Saving…" : "Save update"}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    disabled={busy === `remove-${item.id}`}
                    className="min-h-10 rounded-xl px-3 text-xs font-bold text-[#B83824] hover:bg-[#FDECE8]"
                  >
                    Remove
                  </button>
                </div>

                {item.events.length > 0 && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[11px] font-bold text-[#78847F]">
                      History ({item.events.length})
                    </summary>
                    <ul className="mt-2 space-y-1.5 border-l-2 border-[#E8F5F2] pl-3">
                      {item.events.map((event) => (
                        <li key={event.id} className="text-[11px] text-[#5C6964]">
                          <span className="font-bold text-[#26332F]">
                            {activityStageLabel(event.stage)}
                          </span>{" "}
                          · {formatDate(event.createdAt)}
                          {event.note && (
                            <span className="block text-[#78847F]">{event.note}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
