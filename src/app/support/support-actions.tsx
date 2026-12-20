"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  normalizeSupportPriority,
  normalizeSupportStatus,
  supportPriorityLabel,
  supportStatusLabel,
} from "@/lib/support-display";

type StatusMode = "waiting" | "resolved" | "closed" | "reopened" | null;

type StaffOption = {
  id: string;
  name: string;
  role: string;
  department: string | null;
};

async function postAction(
  type: string,
  body: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch("/api/support/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, ...body }),
  });
  const payload = (await res.json().catch(() => null)) as {
    error?: string;
  } | null;
  return res.ok
    ? { ok: true }
    : { ok: false, error: payload?.error ?? "Action failed" };
}

export function SupportClaimButton({
  ticketId,
  assignedToMe,
  assignedToOther,
  assignedName,
}: {
  ticketId: string;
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
        Assigned to {assignedName ?? "another agent"}
      </span>
    );
  }

  async function claim() {
    setPending(true);
    setError(null);
    try {
      const result = await postAction("claim", { ticketId });
      if (!result.ok) {
        setError(result.error ?? "Could not claim");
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

export function SupportTicketActions({
  ticketId,
  status,
  priority,
  assignedToMe,
  assignedToOther,
  assignedName,
  assignedStaffId,
  staffOptions,
  canReply,
  canAssign,
  canResolve,
}: {
  ticketId: string;
  status: string;
  priority: string;
  assignedToMe: boolean;
  assignedToOther: boolean;
  assignedName: string | null;
  assignedStaffId: string | null;
  staffOptions: StaffOption[];
  canReply: boolean;
  canAssign: boolean;
  canResolve: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [internal, setInternal] = useState(false);
  const [statusMode, setStatusMode] = useState<StatusMode>(null);
  const [statusNote, setStatusNote] = useState("");
  const [assignee, setAssignee] = useState(assignedStaffId ?? "");
  const [priorityValue, setPriorityValue] = useState(
    normalizeSupportPriority(priority),
  );

  const normalizedStatus = normalizeSupportStatus(status);
  const final = ["resolved", "closed"].includes(normalizedStatus);
  const noteRequired = statusMode === "resolved" || statusMode === "closed";
  const noteReady = !noteRequired || statusNote.trim().length >= 3;

  async function run(
    key: string,
    type: string,
    body: Record<string, unknown>,
  ) {
    setPending(key);
    setError(null);
    try {
      const result = await postAction(type, { ticketId, ...body });
      if (!result.ok) {
        setError(result.error ?? "Action failed");
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("Network error");
      return false;
    } finally {
      setPending(null);
    }
  }

  async function sendReply() {
    if (message.trim().length === 0) return;
    const ok = await run("reply", "reply", {
      message: message.trim(),
      internal,
    });
    if (ok) setMessage("");
  }

  async function applyStatus() {
    if (!statusMode) return;
    const nextStatus = statusMode === "reopened" ? "open" : statusMode;
    const ok = await run("status", "status", {
      status: nextStatus,
      resolution: noteRequired ? statusNote.trim() : undefined,
    });
    if (ok) {
      setStatusMode(null);
      setStatusNote("");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {canAssign && !final && !assignedToMe && !assignedToOther && (
          <button
            type="button"
            onClick={() => void run("claim", "claim", {})}
            disabled={pending !== null}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
          >
            {pending === "claim" ? "Claiming..." : "Start review"}
          </button>
        )}
        {canAssign && assignedToMe && (
          <button
            type="button"
            onClick={() => void run("release", "release", {})}
            disabled={pending !== null}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] hover:border-[#087E73] disabled:opacity-60"
          >
            {pending === "release" ? "Releasing..." : "Release"}
          </button>
        )}
        {assignedToOther && (
          <span className="inline-flex min-h-9 items-center rounded-lg bg-[#F7F8F7] px-3 text-[11px] font-bold text-[#5C6964]">
            Assigned to {assignedName ?? "another agent"}
          </span>
        )}
        {canResolve && normalizedStatus !== "waiting" && !final && (
          <button
            type="button"
            onClick={() => {
              setStatusMode("waiting");
              setStatusNote("");
            }}
            disabled={pending !== null}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#BBD3F3] bg-[#EAF1FB] px-3 text-[11px] font-bold text-[#22548A] hover:bg-[#DDE9F8] disabled:opacity-60"
          >
            Waiting on requester
          </button>
        )}
        {canResolve && !final && (
          <button
            type="button"
            onClick={() => {
              setStatusMode("resolved");
              setStatusNote("");
            }}
            disabled={pending !== null}
            className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
          >
            Resolve
          </button>
        )}
        {canResolve && (
          <button
            type="button"
            onClick={() => {
              setStatusMode("closed");
              setStatusNote("");
            }}
            disabled={pending !== null}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] hover:border-[#087E73] disabled:opacity-60"
          >
            Close
          </button>
        )}
        {canResolve && final && (
          <button
            type="button"
            onClick={() => {
              setStatusMode("reopened");
              setStatusNote("");
            }}
            disabled={pending !== null}
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
          >
            Reopen
          </button>
        )}
      </div>

      {statusMode && (
        <div className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3">
          <p className="text-xs font-bold text-[#26332F]">
            {statusMode === "reopened"
              ? "Reopen ticket"
              : `Set status to ${supportStatusLabel(statusMode)}`}
          </p>
          {noteRequired && (
            <textarea
              value={statusNote}
              onChange={(event) => setStatusNote(event.target.value)}
              rows={3}
              maxLength={2000}
              className="mt-2 w-full rounded-lg border border-[#D9E2DD] bg-white px-2 py-1.5 text-xs text-[#26332F] outline-none focus:border-[#087E73]"
              placeholder="Record the resolution or reason for closing."
            />
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void applyStatus()}
              disabled={pending !== null || !noteReady}
              className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
            >
              {pending === "status" ? "Saving..." : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setStatusMode(null)}
              disabled={pending !== null}
              className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {canReply && (
        <div className="rounded-xl border border-[#E5EAE7] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#26332F]">
              {internal ? "Internal note" : "Reply to requester"}
            </p>
            <label className="flex items-center gap-1.5 text-[10px] font-bold text-[#78847F]">
              <input
                type="checkbox"
                checked={internal}
                onChange={(event) => setInternal(event.target.checked)}
                className="h-3.5 w-3.5 accent-[#087E73]"
              />
              Internal only
            </label>
          </div>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={4}
            maxLength={4000}
            className="mt-2 w-full rounded-lg border border-[#D9E2DD] bg-white px-2 py-1.5 text-xs text-[#26332F] outline-none focus:border-[#087E73]"
            placeholder={
              internal
                ? "Add context for the support team. The requester will not see this."
                : "Write a clear reply for the requester."
            }
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] text-[#9AA5A0]">
              {message.length}/4000
            </span>
            <button
              type="button"
              onClick={() => void sendReply()}
              disabled={pending !== null || message.trim().length === 0}
              className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
            >
              {pending === "reply"
                ? "Sending..."
                : internal
                  ? "Save internal note"
                  : "Send reply"}
            </button>
          </div>
        </div>
      )}

      {(canAssign || canResolve) && (
        <div className="grid gap-3 rounded-xl border border-[#E5EAE7] bg-white p-3 sm:grid-cols-2">
          {canAssign && staffOptions.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                Assign ticket
              </p>
              <select
                value={assignee}
                onChange={(event) => setAssignee(event.target.value)}
                className="mt-1 min-h-9 w-full rounded-lg border border-[#D9E2DD] bg-white px-2 text-[11px] font-semibold text-[#26332F] outline-none focus:border-[#087E73]"
              >
                <option value="">Unassigned</option>
                {staffOptions.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} · {member.role}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  void run("assign", "assign", {
                    staffId: assignee || null,
                  })
                }
                disabled={pending !== null}
                className="mt-2 inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-2.5 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
              >
                {pending === "assign" ? "Saving..." : "Save assignee"}
              </button>
            </div>
          )}
          {(canAssign || canResolve) && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                Priority
              </p>
              <select
                value={priorityValue}
                onChange={(event) => setPriorityValue(event.target.value)}
                className="mt-1 min-h-9 w-full rounded-lg border border-[#D9E2DD] bg-white px-2 text-[11px] font-semibold text-[#26332F] outline-none focus:border-[#087E73]"
              >
                {["low", "normal", "high", "urgent"].map((value) => (
                  <option key={value} value={value}>
                    {supportPriorityLabel(value)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  void run("priority", "priority", {
                    priority: priorityValue,
                  })
                }
                disabled={pending !== null}
                className="mt-2 inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-2.5 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
              >
                {pending === "priority" ? "Saving..." : "Save priority"}
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
