import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatDate, formatRelative, loadOperationsHistory, operationsActionLabel } from "@/lib/operations";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function History() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/operations");
  if (!sessionCan(session, "audit.view")) redirect("/operations");

  const history = await loadOperationsHistory(session, 40);

  return (
    <>
      <PageHeader
        eyebrow="Audit visibility"
        title="Operational history"
        description="Recent staff actions and handoffs, scoped to your geographic permissions."
      />

      <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3">
            <h2 className="text-sm font-black text-[#26332F]">Recent activity</h2>
            <p className="text-xs text-[#78847F]">Newest audit entries first.</p>
          </div>
          <div className="space-y-2 p-3">
            {history.length === 0 ? <EmptyState title="No audit entries" description="Staff actions in your scope will appear here." /> : history.map((entry) => (
              <div key={entry.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={entry.result === "success" ? "teal" : "coral"}>{entry.result}</Badge>
                  <Badge>{entry.actorRole ?? "staff"}</Badge>
                </div>
                <p className="mt-1 text-sm font-bold text-[#26332F]">{operationsActionLabel(entry.action)}</p>
                <p className="text-xs text-[#78847F]">{formatDate(entry.createdAt, true)} · {formatRelative(entry.createdAt)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

export default function OperationsHistoryPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><History /></Suspense>;
}
