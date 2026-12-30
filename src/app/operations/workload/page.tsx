import { eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { staff } from "@/db/schema";
import { formatDate, loadOperationsQueues, loadStaffWorkload, operationsScopeLabel, operationsSummary } from "@/lib/operations";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

import { QuickAssignForm } from "../operations-actions";
import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Workload() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/operations");

  const [summary, workload, queues, staffOptions] = await Promise.all([
    operationsSummary(session),
    loadStaffWorkload(session),
    loadOperationsQueues(session, 10),
    sessionCan(session, "staff.view")
      ? db.select({ id: staff.id, name: staff.name }).from(staff).where(eq(staff.isActive, true)).orderBy(staff.name)
      : Promise.resolve([]),
  ]);

  const canAssignSupport = sessionCan(session, "support.assign");

  return (
    <>
      <PageHeader
        eyebrow="Staff coordination"
        title="Workload and assignment controls"
        description={`${operationsScopeLabel(session)} - Balance open cases across teams and keep handoffs visible.`}
        actions={<>
          <Link href="/admin?tab=staff" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Staff directory</Link>
          <Link href="/operations/queues" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Open queues</Link>
        </>}
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Active staff" value={summary.activeStaff} />
          <Stat label="Assigned to me" value={summary.assignedToMe} />
          <Stat label="Open support" value={summary.openSupport} />
          <Stat label="Overdue tickets" value={summary.overdueSupport} />
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="p-0">
            <div className="border-b border-[#F1F4F2] px-4 py-3">
              <h2 className="text-sm font-black text-[#26332F]">Team workload</h2>
              <p className="text-xs text-[#78847F]">Open moderation, verification, and support items by assignee.</p>
            </div>
            <div className="space-y-2 p-3">
              {workload.length === 0 ? <EmptyState title="No staff workload" description="Active staff and their assigned queues appear here." /> : workload.map((row) => (
                <div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#26332F]">{row.name}</p>
                      <p className="text-xs text-[#78847F]">{row.role}{row.department ? ` · ${row.department}` : ""} · Last login {formatDate(row.lastLoginAt, true)}</p>
                    </div>
                    <Badge tone={row.total > 5 ? "coral" : row.total > 0 ? "amber" : "teal"}>{row.total} open</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge>{row.moderation} moderation</Badge>
                    <Badge>{row.verification} verification</Badge>
                    <Badge>{row.support} support</Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-0">
            <div className="border-b border-[#F1F4F2] px-4 py-3">
              <h2 className="text-sm font-black text-[#26332F]">Quick reassignment</h2>
              <p className="text-xs text-[#78847F]">Reassign open support tickets during handoffs.</p>
            </div>
            <div className="space-y-3 p-3">
              {queues.filter((item) => item.kind === "support").length === 0 ? <p className="p-2 text-xs text-[#78847F]">No open support tickets to reassign.</p> : queues.filter((item) => item.kind === "support").map((row) => (
                <div key={row.key} className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                  <p className="text-xs font-bold text-[#26332F]">{row.title}</p>
                  <p className="mt-0.5 text-xs text-[#78847F]">{row.assignedName ? `Assigned ${row.assignedName}` : "Unassigned"}</p>
                  {canAssignSupport && staffOptions.length > 0 && (
                    <div className="mt-2">
                      <QuickAssignForm action="support_assign" caseId={row.key.slice("support:".length)} staffOptions={staffOptions} label="Reassign" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">{label}</p>
      <p className="mt-1 text-2xl font-black text-[#26332F]">{value}</p>
    </div>
  );
}

export default function OperationsWorkloadPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Workload /></Suspense>;
}
