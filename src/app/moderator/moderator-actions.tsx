"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  MANDATORY_CHECKLIST_IDS,
  MODERATION_CHECKLIST,
  MODERATION_CHECKLIST_GROUPS,
  MODERATION_REASONS,
} from "@/lib/moderator-constants";

type Mode =
  | "approve"
  | "correction"
  | "reject"
  | "suspend"
  | "restore"
  | "request_review"
  | "note"
  | "escalate"
  | null;

const MODE_LABELS: Record<Exclude<Mode, null>, string> = {
  approve: "Approve listing",
  correction: "Request correction",
  reject: "Reject listing",
  suspend: "Suspend listing",
  restore: "Restore listing",
  request_review: "Reopen review",
  note: "Add internal note",
  escalate: "Escalate for review",
};

const MODE_TYPES: Record<Exclude<Mode, null>, string> = {
  approve: "approve",
  correction: "correction",
  reject: "reject",
  suspend: "suspend",
  restore: "restore",
  request_review: "request_review",
  note: "note",
  escalate: "escalate",
};

export function ListingReviewActions({
  listingId,
  status,
  assignedToMe,
  flagged,
  ownSubmission,
  approvalMissing,
  canView,
  canApprove,
  canReject,
  canSuspend,
  canRestore,
}: {
  listingId: string;
  status: string;
  assignedToMe: boolean;
  flagged: boolean;
  ownSubmission: boolean;
  approvalMissing: string[];
  canView: boolean;
  canApprove: boolean;
  canReject: boolean;
  canSuspend: boolean;
  canRestore: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [reason, setReason] = useState<string>(MODERATION_REASONS[0].value);
  const [note, setNote] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const openStatus = ["pending", "under_review", "requires_correction"].includes(
    status,
  );
  const showChecklist = openStatus || status === "confirmation_required";
  const canClaim = openStatus && !assignedToMe;
  const mandatoryRemaining = MANDATORY_CHECKLIST_IDS.filter(
    (id) => !checked.includes(id),
  );
  const checklistReady = mandatoryRemaining.length === 0;
  const approveReady =
    canApprove &&
    !ownSubmission &&
    approvalMissing.length === 0 &&
    checklistReady;

  async function post(type: string, body: Record<string, unknown> = {}) {
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/moderator/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, listingId, ...body }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        missing?: string[];
      } | null;
      if (!res.ok) {
        if (payload?.missing?.length) {
          setError(`${payload.error ?? "Action failed"}: ${payload.missing.join(", ")}`);
        } else {
          setError(payload?.error ?? "Action failed");
        }
        return;
      }
      setMessage("Action saved.");
      setMode(null);
      setNote("");
      if (type === "approve") setChecked([]);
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
    if (next === "correction" || next === "reject" || next === "escalate") {
      setReason(MODERATION_REASONS[0].value);
    }
    setNote("");
  }

  function toggleCheck(id: string) {
    setChecked((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  const needsReason =
    mode === "correction" || mode === "reject" || mode === "escalate";
  const needsNote =
    mode === "correction" ||
    mode === "reject" ||
    mode === "suspend" ||
    mode === "note" ||
    mode === "escalate";
  const noteReady = !needsNote || note.trim().length >= 3;
  const noteLabel =
    mode === "approve"
      ? "Note to landlord (optional)"
      : mode === "note"
        ? "Internal note"
        : mode === "escalate"
          ? "Escalation note"
          : mode === "request_review"
            ? "Reason for reopening (optional)"
            : "Note";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {canClaim && (
          <button
            type="button"
            onClick={() => void post("claim")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
          >
            {pending ? "Saving..." : "Start review"}
          </button>
        )}
        {openStatus && assignedToMe && (
          <button
            type="button"
            onClick={() => void post("release")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] hover:border-[#087E73] disabled:opacity-60"
          >
            {pending ? "Saving..." : "Release"}
          </button>
        )}
        {canApprove && !ownSubmission && (
          <button
            type="button"
            onClick={() => start("approve")}
            disabled={pending || !approveReady}
            title={
              !checklistReady
                ? "Complete all mandatory checklist items first"
                : approvalMissing.length > 0
                  ? "Resolve missing listing information first"
                  : undefined
            }
            className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Approve
          </button>
        )}
        {canReject && (
          <button
            type="button"
            onClick={() => start("correction")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-amber-200 bg-amber-50 px-3 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
          >
            Request correction
          </button>
        )}
        {canReject && (
          <button
            type="button"
            onClick={() => start("reject")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-red-200 bg-red-50 px-3 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-60"
          >
            Reject
          </button>
        )}
        {canSuspend && ["available", "approved"].includes(status) && (
          <button
            type="button"
            onClick={() => start("suspend")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-red-200 bg-white px-3 text-[11px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            Suspend
          </button>
        )}
        {canRestore && status === "suspended" && (
          <button
            type="button"
            onClick={() => start("restore")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
          >
            Restore
          </button>
        )}
        {canApprove &&
          ["rejected", "requires_correction", "available", "approved"].includes(
            status,
          ) && (
            <button
              type="button"
              onClick={() => start("request_review")}
              disabled={pending}
              className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
            >
              Reopen review
            </button>
          )}
        {canView && (
          <button
            type="button"
            onClick={() => start("note")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] hover:border-[#087E73] disabled:opacity-60"
          >
            Internal note
          </button>
        )}
        {canView && (
          <button
            type="button"
            onClick={() => start("escalate")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-amber-200 bg-amber-50 px-3 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
          >
            Escalate
          </button>
        )}
        {flagged && canView && (
          <button
            type="button"
            onClick={() => void post("clear_flag")}
            disabled={pending}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] hover:border-[#087E73] disabled:opacity-60"
          >
            Clear flag
          </button>
        )}
      </div>

      {showChecklist && (
        <div className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#26332F]">
                Review checklist
              </p>
              <p className="text-[11px] text-[#78847F]">
                {checked.length}/{MODERATION_CHECKLIST.length} checked ·{" "}
                {mandatoryRemaining.length} mandatory remaining
              </p>
            </div>
            <button
              type="button"
              onClick={() => setChecked([])}
              disabled={pending || checked.length === 0}
              className="text-[10px] font-bold text-[#78847F] hover:text-[#26332F] disabled:opacity-40"
            >
              Reset
            </button>
          </div>
          <div className="mt-2 space-y-3">
            {MODERATION_CHECKLIST_GROUPS.map((group) => (
              <div key={group}>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                  {group}
                </p>
                <ul className="mt-1 space-y-1">
                  {MODERATION_CHECKLIST.filter(
                    (item) => item.group === group,
                  ).map((item) => (
                    <li key={item.id}>
                      <label className="flex cursor-pointer items-start gap-2 rounded-lg px-1 py-1 text-[11px] leading-4 text-[#5C6964] hover:bg-white">
                        <input
                          type="checkbox"
                          checked={checked.includes(item.id)}
                          onChange={() => toggleCheck(item.id)}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#087E73]"
                        />
                        <span>
                          <span className="font-semibold text-[#26332F]">
                            {item.label}
                          </span>
                          {item.mandatory && (
                            <span className="ml-1 text-[9px] font-bold uppercase text-[#B83824]">
                              Required
                            </span>
                          )}
                          {item.hint && (
                            <span className="mt-0.5 block text-[10px] text-[#9AA5A0]">
                              {item.hint}
                            </span>
                          )}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {!checklistReady && (
            <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[10px] font-semibold text-amber-800">
              Approval stays disabled until every required check is complete.
            </p>
          )}
          {approvalMissing.length > 0 && (
            <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2 py-1.5 text-[10px] font-semibold text-red-700">
              Missing before approval: {approvalMissing.join(", ")}.
            </p>
          )}
          {ownSubmission && (
            <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2 py-1.5 text-[10px] font-semibold text-red-700">
              You cannot approve a listing you submitted yourself. Ask another
              moderator to review it.
            </p>
          )}
        </div>
      )}

      {mode && (
        <div className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3">
          <p className="text-xs font-bold text-[#26332F]">{MODE_LABELS[mode]}</p>
          {needsReason && (
            <label className="mt-2 block">
              <span className="mb-1 block text-[11px] font-bold text-[#5C6964]">
                Reason
              </span>
              <select
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="min-h-9 w-full rounded-lg border border-[#D9E2DD] bg-white px-2 text-xs text-[#26332F] outline-none focus:border-[#087E73]"
              >
                {MODERATION_REASONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="mt-2 block">
            <span className="mb-1 block text-[11px] font-bold text-[#5C6964]">
              {noteLabel}
              {needsNote ? " *" : ""}
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              maxLength={500}
              className="w-full rounded-lg border border-[#D9E2DD] bg-white px-2 py-1.5 text-xs text-[#26332F] outline-none focus:border-[#087E73]"
              placeholder={
                mode === "approve"
                  ? "Optional message shown to the landlord."
                  : mode === "note"
                    ? "Internal context for the moderation team. Not shown to the landlord."
                    : mode === "escalate"
                      ? "Explain why a supervisor or security lead should review this listing."
                      : mode === "request_review"
                        ? "Optional context for the next reviewer."
                        : "Explain what needs to change. This is shown to the landlord."
              }
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void post(MODE_TYPES[mode], {
                  reason,
                  note: note.trim(),
                  ...(mode === "approve" ? { checklist: checked } : {}),
                })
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

export function QueueClaimButton({
  listingId,
  assignedToMe,
}: {
  listingId: string;
  assignedToMe: boolean;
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

  async function claim() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/moderator/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "claim", listingId }),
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

export function ListingQuickActions({
  listingId,
  status,
  flagged,
  relatedListingId,
  mode,
  canReject,
}: {
  listingId: string;
  status?: string;
  flagged?: boolean;
  relatedListingId?: string;
  mode: "suspicious" | "duplicate" | "approved";
  canReject: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function post(type: string, body: Record<string, unknown> = {}) {
    setPending(type);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/moderator/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, listingId, ...body }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setError(payload?.error ?? "Action failed");
        return;
      }
      setMessage("Action saved.");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(null);
    }
  }

  if (mode === "duplicate") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {canReject && status !== "rejected" && (
          <button
            type="button"
            onClick={() =>
              void post("duplicate_confirm", {
                relatedListingId,
                reason: "duplicate_listing",
                note: "Confirmed by moderator duplicate review.",
              })
            }
            disabled={pending !== null}
            className="inline-flex min-h-8 items-center rounded-lg border border-red-200 bg-red-50 px-3 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-60"
          >
            {pending === "duplicate_confirm"
              ? "Saving..."
              : "Mark this listing duplicate"}
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            void post("duplicate_separate", {
              relatedListingId,
              note: "Moderator reviewed the match and kept both listings separate.",
            })
          }
          disabled={pending !== null}
          className="inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
        >
          {pending === "duplicate_separate" ? "Saving..." : "Keep separate"}
        </button>
        {error && <span className="text-[10px] text-red-600">{error}</span>}
        {message && (
          <span className="text-[10px] text-emerald-700">{message}</span>
        )}
      </div>
    );
  }

  if (mode === "approved") {
    if (!["available", "approved"].includes(status ?? "")) return null;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            void post("request_review", {
              note: "Requested re-review from the approved listings view.",
            })
          }
          disabled={pending !== null}
          className="inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
        >
          {pending === "request_review" ? "Saving..." : "Request re-review"}
        </button>
        {error && <span className="text-[10px] text-red-600">{error}</span>}
        {message && (
          <span className="text-[10px] text-emerald-700">{message}</span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {flagged && (
        <button
          type="button"
          onClick={() =>
            void post("clear_flag", {
              note: "Flag cleared after suspicious listing review.",
            })
          }
          disabled={pending !== null}
          className="inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
        >
          {pending === "clear_flag" ? "Saving..." : "Clear flag"}
        </button>
      )}
      <button
        type="button"
        onClick={() =>
          void post("escalate", {
            reason: "suspected_broker",
            note: "Escalated from the suspicious listings review.",
          })
        }
        disabled={pending !== null}
        className="inline-flex min-h-8 items-center rounded-lg border border-amber-200 bg-amber-50 px-3 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
      >
        {pending === "escalate" ? "Saving..." : "Escalate"}
      </button>
      {error && <span className="text-[10px] text-red-600">{error}</span>}
      {message && <span className="text-[10px] text-emerald-700">{message}</span>}
    </div>
  );
}
