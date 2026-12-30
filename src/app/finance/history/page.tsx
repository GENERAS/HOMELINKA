import { redirect } from "next/navigation";
import { Suspense } from "react";

import { financeActionLabel, formatDate, formatRelative, loadFinanceHistory, metadataValue } from "@/lib/finance";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, EmptyState, PageHeader } from "../ui";

function toneFor(action: string): "teal" | "coral" | "blue" | "amber" | "gray" {
  if (action === "refund.decide") return "teal";
  if (action === "payment.reconcile") return "blue";
  if (action === "refund.create") return "amber";
  return "gray";
}

async function History() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/finance/history");
  const rows = await loadFinanceHistory(session, 160);

  return (
    <>
      <PageHeader eyebrow="Audit trail" title="Finance history" description="Payment reconciliations and refund decisions recorded for accountability." />
      <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 lg:px-8">
        {rows.length === 0 ? <EmptyState title="No finance activity yet" description="Finance actions will appear here as payments are reconciled and refunds are decided." actionHref="/finance/transactions" actionLabel="Open transactions" /> : (
          <ol className="space-y-2">
            {rows.map((entry) => {
              const status = metadataValue(entry.metadata, "status") ?? metadataValue(entry.metadata, "decision");
              return (
                <li key={entry.id}>
                  <div className="flex items-start gap-3 rounded-xl border border-[#E5EAE7] bg-white p-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#087E73]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-bold text-[#26332F]">{financeActionLabel(entry.action)}</p>
                        <Badge tone={toneFor(entry.action)}>{entry.action.replace(".", " ")}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#78847F]">{entry.actorRole ?? "staff"}{entry.entityId ? ` · ${entry.entityType} ${entry.entityId.slice(0, 8)}` : ""}{status ? ` · ${status}` : ""}</p>
                      {entry.reason && <p className="mt-1 text-xs leading-5 text-[#5C6964]">{entry.reason}</p>}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs text-[#9AA5A0]">{formatRelative(entry.createdAt)}</p>
                      <p className="text-xs text-[#9AA5A0]">{formatDate(entry.createdAt)}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </>
  );
}

export default function FinanceHistoryPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><History /></Suspense>;
}
