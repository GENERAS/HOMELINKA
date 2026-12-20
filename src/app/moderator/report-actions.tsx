"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Mode = "dismiss" | "correction" | "suspend" | null;

const MODE_LABELS: Record<Exclude<Mode, null>, string> = {
  dismiss: "Dismiss report",
  correction: "Send listing for correction",
  suspend: "Suspend reported listing",
};

const MODE_TYPES: Record<Exclude<Mode, null>, string> = {
  dismiss: "report_dismiss",
  correction: "report_correction",
  suspend: "report_suspend",
};

export function ReportActions({
  reportId,
  listingId,
  listingStatus,
  canReject,
  canSuspend,
}: {
  reportId: string;
  listingId: string;
  listingStatus: string;
  canReject: boolean;
  canSuspend: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const noteRequired = mode === "correction" || mode === "suspend";
  const noteReady = !noteRequired || note.trim().length >= 3;

  async function submit() {
    if (!mode) return;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/moderator/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: MODE_TYPES[mode],
          reportId,
          listingId,
          note: note.trim(),
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setError(payload?.error ?? "Action failed");
        return;
      }
      setMessage("Report updated.");
      setMode(null);
      setNote("");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {canReject && (
          <button
            type="button"
            onClick={() => {
              setMode("dismiss");
              setNote("");
              setError(null);
              setMessage(null);
            }}
            disabled={pending}
            className="inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-2.5 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
          >
            Dismiss
          </button>
        )}
        {canReject && listingStatus !== "requires_correction" && (
          <button
            type="button"
            onClick={() => {
              setMode("correction");
              setNote("");
              setError(null);
              setMessage(null);
            }}
            disabled={pending}
            className="inline-flex min-h-8 items-center rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
          >
            Needs correction
          </button>
        )}
        {canSuspend && listingStatus !== "suspended" && (
          <button
            type="button"
            onClick={() => {
              setMode("suspend");
              setNote("");
              setError(null);
              setMessage(null);
            }}
            disabled={pending}
            className="inline-flex min-h-8 items-center rounded-lg border border-red-200 bg-white px-2.5 text-[11px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            Suspend listing
          </button>
        )}
      </div>

      {mode && (
        <div className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3">
          <p className="text-xs font-bold text-[#26332F]">{MODE_LABELS[mode]}</p>
          <p className="mt-1 text-[11px] text-[#78847F]">
            {mode === "dismiss"
              ? "Dismiss when the report is not supported by the listing record. Add a short note for the audit trail."
              : "This note is recorded in the audit trail and shown to the landlord where relevant."}
          </p>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={500}
            className="mt-2 w-full rounded-lg border border-[#D9E2DD] bg-white px-2 py-1.5 text-xs text-[#26332F] outline-none focus:border-[#087E73]"
            placeholder={noteRequired ? "Required note" : "Optional note"}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void submit()}
              disabled={pending || !noteReady}
              className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
            >
              {pending ? "Saving..." : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setMode(null)}
              disabled={pending}
              className="inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700">
          {message}
        </p>
      )}
    </div>
  );
}
