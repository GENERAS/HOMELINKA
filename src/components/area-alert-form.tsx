"use client";

import { useState } from "react";

import { isRwandanPhone } from "@/lib/phone";

export type AlertAreaCodes = {
  provinceCode: number;
  districtCode: number;
  sectorCode?: string;
  cellCode?: number;
  villageCode?: number;
};

export function AreaAlertForm({
  area,
  label,
}: {
  area: AlertAreaCodes;
  label: string;
}) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = phone.replace(/\D/g, "");
    if (!isRwandanPhone(normalized)) {
      setMessage("Enter a valid Rwandan phone number (078... / 073...).");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalized, ...area }),
      });
      if (!res.ok) {
        setMessage("Could not save your alert. Try again.");
        return;
      }
      setDone(true);
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm text-brand-700   ">
        Alert saved. We&apos;ll text you when a room is listed in {label}.
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-xl border border-dashed border-border-strong p-4 "
    >
      <p className="text-sm font-semibold text-ink ">
        Nothing in {label} yet.
      </p>
      <p className="mt-1 text-xs text-muted">
        Leave your number and we&apos;ll text you the moment a room
        appears here.
      </p>
      <div className="mt-3 flex gap-2">
        <input
          type="tel"
          inputMode="numeric"
          placeholder="0788 123 456"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500  "
        />
        <button
          type="submit"
          disabled={busy}
          className="shrink-0 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Alert me"}
        </button>
      </div>
      {message && <p className="mt-2 text-xs text-red-600">{message}</p>}
    </form>
  );
}
