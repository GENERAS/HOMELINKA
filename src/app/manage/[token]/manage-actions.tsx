"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ManageActions({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function act(action: "confirm" | "vacant" | "occupied") {
    setBusy(action);
    setMessage(null);
    try {
      const res = await fetch(`/api/manage/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        setMessage("Could not update this room. Try again.");
        return;
      }
      setMessage(
        action === "occupied"
          ? "Marked as rented. It hides from the feed shortly."
          : "Confirmed still vacant. It stays live for 14 more days.",
      );
      router.refresh();
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void act("confirm")}
          disabled={busy !== null}
          className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {busy === "confirm" ? "Saving…" : "Still vacant — keep it live"}
        </button>
        <button
          type="button"
          onClick={() => void act("occupied")}
          disabled={busy !== null}
          className="rounded-xl border border-border-strong px-4 py-3 text-sm font-semibold text-secondary hover:bg-surface-muted disabled:opacity-60   "
        >
          {busy === "occupied" ? "Saving…" : "Mark as rented"}
        </button>
      </div>
      <button
        type="button"
        onClick={() => void act("vacant")}
        disabled={busy !== null}
        className="w-full rounded-xl border border-brand-500 px-4 py-2.5 text-sm font-semibold text-brand-600 hover:bg-brand-50 disabled:opacity-60   "
      >
        {busy === "vacant" ? "Saving…" : "It is vacant again"}
      </button>
      {message && (
        <p className="text-center text-sm text-brand-600 ">
          {message}
        </p>
      )}
    </div>
  );
}
