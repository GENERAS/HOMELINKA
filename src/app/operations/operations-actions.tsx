"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { buttonClass, inputClass } from "./ui";

type AssignmentAction = "support_assign" | "moderation_assign" | "verification_assign";

export function QuickAssignForm({
  action,
  caseId,
  staffOptions,
  currentStaffId,
  label = "Assign",
}: {
  action: AssignmentAction;
  caseId: string;
  staffOptions: { id: string; name: string }[];
  currentStaffId?: string | null;
  label?: string;
}) {
  const router = useRouter();
  const [staffId, setStaffId] = useState(currentStaffId ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, caseId, staffId: staffId || null }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(data.error === "forbidden" ? "Not permitted for your scope." : "Could not update assignment.");
        return;
      }
      setMessage("Assignment saved.");
      router.refresh();
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-1.5">
      <select value={staffId} onChange={(event) => setStaffId(event.target.value)} className={inputClass + " min-h-8 w-36 px-2 py-1 text-xs"} aria-label="Assign staff">
        <option value="">Unassigned</option>
        {staffOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>
      <button type="submit" disabled={busy} className={buttonClass + " min-h-8 px-3 text-xs"}>{busy ? "Saving..." : label}</button>
      {message && <span className="text-xs text-[#78847F]">{message}</span>}
    </form>
  );
}
