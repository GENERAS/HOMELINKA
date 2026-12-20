"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Mode = "approve" | "reject" | "info_requested" | null;

const MODE_LABELS: Record<Exclude<Mode, null>, string> = {
  approve: "Approve verification",
  reject: "Reject verification",
  info_requested: "Request more information",
};

const MODE_TYPES: Record<Exclude<Mode, null>, string> = {
  approve: "approve",
  reject: "reject",
  info_requested: "info_requested",
};

export function VerificationActions({
  caseId,
  status,
  subjectLabel,
  assignedToMe,
  assignedToOther,
  assignedName,
  canReview,
  canApprove,
  canReject,
}: {
  caseId: string;
  status: string;
  subjectLabel: string;
  assignedToMe: boolean;
  assignedToOther: boolean;
  assignedName: string | null;
  canReview: boolean;
  canApprove: boolean;
  canReject: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const final = ["approved", "verified", "rejected", "expired"].includes(
    status,
  );
  const open = !final;

  async function post(type: string, body: Record<string, unknown> = {}) {
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/verification/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, caseId, ...body }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setError(payload?.error ?? "Action failed");
        return;
      }
      setMessage("Action saved.");
      setMode(null);
      setNote("");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  function start(next: Exclude<Mode, null>) {
    setMode(next);
    setError(null);
    setMessage(null);
    setNote("");
  }

  const needsNote = mode === "reject" || mode === "info_requested";
  const noteReady = !needsNote || note.trim().length >= 3;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {canReview && open && !assignedToMe && !assignedToOther && (
          <button
            type="button"
            onClick={() => void post("claim")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
          >
            {pending ? "Saving..." : "Start review"}
          </button>
        )}
        {canReview && open && assignedToMe && (
          <button
            type="button"
            onClick={() => void post("release")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] hover:border-[#087E73] disabled:opacity-60"
          >
            {pending ? "Saving..." : "Release"}
          </button>
        )}
        {assignedToOther && (
          <span className="inline-flex min-h-9 items-center rounded-lg bg-[#F7F8F7] px-3 text-[11px] font-bold text-[#5C6964]">
            Assigned to {assignedName ?? "another officer"}
          </span>
        )}
        {open && canApprove && (
          <button
            type="button"
            onClick={() => start("approve")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
          >
            Approve
          </button>
        )}
        {open && canReject && (
          <button
            type="button"
            onClick={() => start("info_requested")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#BBD3F3] bg-[#EAF1FB] px-3 text-[11px] font-bold text-[#22548A] hover:bg-[#DDE9F8] disabled:opacity-60"
          >
            Request info
          </button>
        )}
        {open && canReject && (
          <button
            type="button"
            onClick={() => start("reject")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-red-200 bg-red-50 px-3 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-60"
          >
            Reject
          </button>
        )}
      </div>

      {mode && (
        <div className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3">
          <p className="text-xs font-bold text-[#26332F]">{MODE_LABELS[mode]}</p>
          <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
            {mode === "approve"
              ? `Approve ${subjectLabel.toLowerCase()} when the evidence is complete and matches the record.`
              : mode === "info_requested"
                ? "The case stays open and the landlord is asked for the missing evidence."
                : "Rejection is recorded in the audit trail and shared with the landlord."}
          </p>
          <label className="mt-2 block">
            <span className="mb-1 block text-[11px] font-bold text-[#5C6964]">
              Note{mode === "approve" ? " (optional)" : " *"}
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              maxLength={500}
              className="w-full rounded-lg border border-[#D9E2DD] bg-white px-2 py-1.5 text-xs text-[#26332F] outline-none focus:border-[#087E73]"
              placeholder={
                mode === "approve"
                  ? "Optional internal note for the decision."
                  : "Explain what is needed or why the case cannot be approved."
              }
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void post(MODE_TYPES[mode], { note: note.trim() })
              }
              disabled={pending || !noteReady}
              className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
            >
              {pending ? "Saving..." : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setMode(null)}
              disabled={pending}
              className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] disabled:opacity-60"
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

export function VerificationClaimButton({
  caseId,
  assignedToMe,
  assignedToOther,
  assignedName,
}: {
  caseId: string;
  assignedToMe: boolean;
  assignedToOther: boolean;
  assignedName: string | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (assignedToMe) {
    return (
      <span className="text-[11px] font-bold text-[#087E73]">
        Assigned to you
      </span>
    );
  }
  if (assignedToOther) {
    return (
      <span className="text-[11px] text-[#78847F]">
        Assigned to {assignedName ?? "another officer"}
      </span>
    );
  }

  async function claim() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/verification/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "claim", caseId }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(payload?.error ?? "Could not claim");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => void claim()}
        disabled={pending}
        className="inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-2.5 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
      >
        {pending ? "Claiming..." : "Claim"}
      </button>
      {error && <span className="text-[10px] text-red-600">{error}</span>}
    </div>
  );
}
