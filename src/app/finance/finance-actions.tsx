"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

async function postAdminAction(type: string, body: Record<string, unknown>) {
  const res = await fetch("/api/admin/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, ...body }),
  });
  const payload = (await res.json().catch(() => null)) as { error?: string } | null;
  return res.ok ? { ok: true as const } : { ok: false as const, error: payload?.error ?? "Action failed" };
}

export function ReconcilePaymentButton({ unlockId, status }: { unlockId: string; status: "completed" | "failed" | "pending" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    if (!confirm(`Mark this payment as ${status}?`)) return;
    setPending(true); setError(null);
    try {
      const result = await postAdminAction("payment_reconcile", { unlockId, status });
      if (!result.ok) { setError(result.error ?? "Failed"); return; }
      router.refresh();
    } catch { setError("Network error"); } finally { setPending(false); }
  }
  const cls = status === "completed" ? "border-[#BFE2D7] bg-[#F0F8F6] text-[#05584F]" : status === "failed" ? "border-[#F2D2CC] bg-[#FDECE8] text-[#B83824]" : "border-[#E9D8A8] bg-[#FFF8E8] text-[#8A5A00]";
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => void run()} disabled={pending} className={`inline-flex min-h-8 items-center rounded-lg border px-2.5 text-xs font-bold hover:opacity-90 disabled:opacity-60 ${cls}`}>{pending ? "Saving..." : `Mark ${status}`}</button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

export function RefundDecisionActions({ refundId, canDecide }: { refundId: string; canDecide: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<"approved" | "rejected" | "refunded" | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!canDecide) return <span className="text-xs text-[#78847F]">View only</span>;
  async function decide(decision: "approved" | "rejected" | "refunded") {
    if (!confirm(`${decision[0].toUpperCase()}${decision.slice(1)} this refund request?`)) return;
    setPending(decision); setError(null);
    try {
      const result = await postAdminAction("refund_decide", { refundId, decision, note: note.trim() || undefined });
      if (!result.ok) { setError(result.error ?? "Failed"); return; }
      setNote("");
      router.refresh();
    } catch { setError("Network error"); } finally { setPending(null); }
  }
  return (
    <div className="space-y-2">
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Decision note (optional)" className="min-h-9 w-full rounded-lg border border-[#D9E2DD] bg-white px-2.5 text-xs text-[#26332F] outline-none focus:border-[#087E73]" />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending !== null} onClick={() => void decide("approved")} className="inline-flex min-h-8 items-center rounded-lg border border-[#BFE2D7] bg-[#F0F8F6] px-2.5 text-xs font-bold text-[#05584F] disabled:opacity-60">{pending === "approved" ? "..." : "Approve"}</button>
        <button type="button" disabled={pending !== null} onClick={() => void decide("refunded")} className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-2.5 text-xs font-bold text-white disabled:opacity-60">{pending === "refunded" ? "..." : "Mark refunded"}</button>
        <button type="button" disabled={pending !== null} onClick={() => void decide("rejected")} className="inline-flex min-h-8 items-center rounded-lg border border-[#F2D2CC] bg-[#FDECE8] px-2.5 text-xs font-bold text-[#B83824] disabled:opacity-60">{pending === "rejected" ? "..." : "Reject"}</button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
