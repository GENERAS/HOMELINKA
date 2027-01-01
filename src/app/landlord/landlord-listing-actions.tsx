"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LandlordListingActions({
  listingId,
  status,
}: {
  listingId: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(action: string) {
    if (
      action === "archive" &&
      !window.confirm(
        "Archive this property? It will be removed from active lists. You can restore it as a draft later.",
      )
    ) {
      return;
    }
    setBusy(action);
    setError(null);
    try {
      const res = await fetch("/api/landlord/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, action, confirm: action === "archive" }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(data?.error ?? "Action failed.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(null);
    }
  }

  const secondary =
    "inline-flex min-h-8 items-center rounded-lg border border-[#D7DEDA] px-2.5 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F7] disabled:opacity-60";

  return (
    <div className="space-y-1 pt-1">
      <div className="flex flex-wrap gap-1.5">
        {(status === "confirmation_required" ||
          status === "expired" ||
          status === "temporarily_unavailable") && (
          <button
            type="button"
            onClick={() => void act("confirm")}
            disabled={busy != null}
            className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-2.5 text-xs font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
          >
            {busy === "confirm" ? "Saving…" : "Confirm available"}
          </button>
        )}
        {status === "available" && (
          <>
            <button
              type="button"
              onClick={() => void act("rented")}
              disabled={busy != null}
              className={secondary}
            >
              {busy === "rented" ? "Saving…" : "Mark rented"}
            </button>
            <button
              type="button"
              onClick={() => void act("pause")}
              disabled={busy != null}
              className={secondary}
            >
              {busy === "pause" ? "Saving…" : "Pause"}
            </button>
          </>
        )}
        {(status === "pending" ||
          status === "requires_correction" ||
          status === "under_review") && (
          <span className="text-xs text-[#78847F]">
            {status === "requires_correction"
              ? "Open the property to correct and resubmit."
              : "Awaiting platform review."}
          </span>
        )}
        {status === "rented" && (
          <button
            type="button"
            onClick={() => void act("vacant")}
            disabled={busy != null}
            className={secondary}
          >
            {busy === "vacant" ? "Saving…" : "Mark available again"}
          </button>
        )}
        {(status === "available" ||
          status === "expired" ||
          status === "confirmation_required" ||
          status === "temporarily_unavailable" ||
          status === "rejected" ||
          status === "draft") && (
          <button
            type="button"
            onClick={() => void act("archive")}
            disabled={busy != null}
            className={secondary}
          >
            {busy === "archive" ? "Saving…" : "Archive"}
          </button>
        )}
        {status === "archived" && (
          <button
            type="button"
            onClick={() => void act("unarchive")}
            disabled={busy != null}
            className={secondary}
          >
            {busy === "unarchive" ? "Saving…" : "Restore as draft"}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
