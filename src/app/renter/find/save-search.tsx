"use client";

import { useState } from "react";

import { buttonClass, inputClass } from "../ui";

export function SaveSearch({
  filters,
  defaultName,
}: {
  filters: Record<string, string>;
  defaultName: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName);
  const [alerts, setAlerts] = useState(true);
  const [frequency, setFrequency] = useState("daily");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setStatus(null);
    try {
      const response = await fetch("/api/renter/searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          filters,
          alertsEnabled: alerts,
          frequency,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setStatus(
          data.error === "invalid_input"
            ? "Add a name with at least 2 characters."
            : "Could not save this search. Try again.",
        );
        return;
      }
      setStatus("Search saved.");
      setOpen(false);
    } catch {
      setStatus("Could not save this search. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={buttonClass}
        >
          Save this search
        </button>
        {status && <span className="text-xs text-[#5C6964]">{status}</span>}
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-[#E5EAE7] bg-white p-3 sm:max-w-md">
      <p className="text-xs font-black text-[#26332F]">
        Save search &amp; get alerts
      </p>
      <div className="mt-2 space-y-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          placeholder="e.g. 2-bedroom in Kicukiro"
          className={inputClass}
        />
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C6964]">
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={alerts}
              onChange={(event) => setAlerts(event.target.checked)}
              className="h-4 w-4 accent-[#087E73]"
            />
            Email/SMS alerts for new matches
          </label>
          <select
            value={frequency}
            onChange={(event) => setFrequency(event.target.value)}
            className="min-h-8 rounded-lg border border-[#D9E2DD] bg-white px-2 text-xs"
          >
            <option value="instant">Instant</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>
        {status && <p className="text-xs text-[#B83824]">{status}</p>}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className={buttonClass}
          >
            {busy ? "Saving…" : "Save search"}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-10 rounded-xl px-3 text-xs font-bold text-[#78847F] hover:bg-[#F7F8F7]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
