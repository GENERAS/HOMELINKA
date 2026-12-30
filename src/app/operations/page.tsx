import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  formatDate,
  formatRelative,
  loadOperationsHistory,
  loadOperationsIncidents,
  loadOperationsQueues,
  loadRegionalPerformance,
  loadStaffWorkload,
  operationsActionLabel,
  operationsScopeLabel,
  operationsStatusTone,
  operationsSummary,
} from "@/lib/operations";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/operations");

  const [summary, queues, workload, regions, incidents, history] = await Promise.all([
    operationsSummary(session),
    loadOperationsQueues(session, 8),
    loadStaffWorkload(session),
    loadRegionalPerformance(session),
    loadOperationsIncidents(session, 4),
    loadOperationsHistory(session, 6),
  ]);

  const attention = summary.overdueSupport + summary.escalatedSupport + summary.openIncidents + summary.openSystemErrors;

  return (
    <>
      <PageHeader
        eyebrow="Operations command"
        title={`Good to see you, ${session.name.split(" ")[0]}`}
        description={`${operationsScopeLabel(session)} - Coordinate daily queues, staff handoffs, escalations, and service levels.`}
        actions={<>
          <Link href="/operations/reports" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Reports</Link>
          <Link href="/operations/queues" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Open queues</Link>
        </>}
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Attention required" value={attention} href="/operations/incidents" />
          <Stat label="Pending moderation" value={summary.pendingModeration} href="/operations/queues?tab=moderation" />
          <Stat label="Pending verification" value={summary.pendingVerification} href="/operations/queues?tab=verification" />
          <Stat label="Open support" value={summary.openSupport} href="/operations/queues?tab=support" />
          <Stat label="Open incidents" value={summary.openIncidents} href="/operations/incidents" />
          <Stat label="Assigned to me" value={summary.assignedToMe} href="/operations/workload" />
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div><h2 className="text-sm font-black text-[#26332F]">Active queues</h2><p className="text-xs text-[#78847F]">Cross-department work needing coordination.</p></div>
                <Link href="/operations/queues" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link>
              </div>
              <div className="space-y-2 p-3">
                {queues.length === 0 ? <EmptyState title="Queues are clear" description="No pending moderation, verification, support, or report items in your scope." /> : queues.map((row) => (
                  <Link key={row.key} href={row.href} className="block rounded-xl border border-[#E5EAE7] bg-white p-3 hover:border-[#087E73]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={row.overdue ? "coral" : operationsStatusTone(row.status)}>{row.overdue ? "overdue" : row.status}</Badge>
                      <Badge tone="blue">{row.kind}</Badge>
                      {row.priority === "high" && <Badge tone="coral">escalated</Badge>}
                      {row.assignedName && <Badge>Assigned {row.assignedName}</Badge>}
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-[#26332F]">{row.title}</p>
                    <p className="truncate text-xs text-[#78847F]">{row.detail} · {formatRelative(row.createdAt)}</p>
                  </Link>
                ))}
              </div>
            </Card>

            <div className="grid gap-5 sm:grid-cols-2">
              <Card className="p-0">
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                  <div><h2 className="text-sm font-black text-[#26332F]">Staff workload</h2><p className="text-xs text-[#78847F]">Active open items per staff member.</p></div>
                  <Link href="/operations/workload" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link>
                </div>
                <div className="space-y-2 p-3">
                  {workload.slice(0, 5).length === 0 ? <p className="p-2 text-xs text-[#78847F]">No active staff in scope.</p> : workload.slice(0, 5).map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E5EAE7] bg-white px-3 py-2">
                      <div className="min-w-0"><p className="truncate text-xs font-bold text-[#26332F]">{row.name}</p><p className="truncate text-xs text-[#9AA5A0]">{row.role}</p></div>
                      <Badge tone={row.total > 5 ? "coral" : row.total > 0 ? "amber" : "teal"}>{row.total} open</Badge>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-0">
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                  <div><h2 className="text-sm font-black text-[#26332F]">Regional performance</h2><p className="text-xs text-[#78847F]">Listing coverage by district.</p></div>
                  <Link href="/operations/reports" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link>
                </div>
                <div className="space-y-2 p-3">
                  {regions.slice(0, 5).length === 0 ? <p className="p-2 text-xs text-[#78847F]">No regional listings in scope.</p> : regions.slice(0, 5).map((row, index) => (
                    <div key={`${row.province}-${row.district}-${index}`} className="flex items-center justify-between gap-2 rounded-xl border border-[#E5EAE7] bg-white px-3 py-2">
                      <div className="min-w-0"><p className="truncate text-xs font-bold text-[#26332F]">{row.district ?? "Unknown district"}</p><p className="truncate text-xs text-[#9AA5A0]">{row.province ?? "Unknown province"}</p></div>
                      <Badge tone="teal">{row.available}/{row.total} live</Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          <div className="space-y-5">
            <Card className="p-0">
              <div className="border-b border-[#F1F4F2] px-4 py-3">
                <h2 className="text-sm font-black text-[#26332F]">Service levels (24h)</h2>
                <p className="text-xs text-[#78847F]">Throughput and overdue load.</p>
              </div>
              <div className="space-y-3 p-4 text-xs">
                <div className="flex justify-between"><span className="text-[#78847F]">Moderation decisions</span><span className="font-bold text-[#26332F]">{summary.moderationDecisions24h}</span></div>
                <div className="flex justify-between"><span className="text-[#78847F]">Verification decisions</span><span className="font-bold text-[#26332F]">{summary.verificationDecisions24h}</span></div>
                <div className="flex justify-between"><span className="text-[#78847F]">Tickets resolved</span><span className="font-bold text-[#26332F]">{summary.resolvedTickets24h}</span></div>
                <div className="flex justify-between"><span className="text-[#78847F]">Overdue tickets</span><span className="font-bold text-[#B83824]">{summary.overdueSupport}</span></div>
                <div className="flex justify-between"><span className="text-[#78847F]">High-priority escalations</span><span className="font-bold text-[#B83824]">{summary.escalatedSupport}</span></div>
                <div className="flex justify-between"><span className="text-[#78847F]">Open system errors</span><span className="font-bold text-[#26332F]">{summary.openSystemErrors}</span></div>
                <div className="flex justify-between"><span className="text-[#78847F]">Open reports</span><span className="font-bold text-[#26332F]">{summary.openReports}</span></div>
                <div className="flex justify-between"><span className="text-[#78847F]">Available listings</span><span className="font-bold text-[#26332F]">{summary.availableListings}</span></div>
              </div>
            </Card>

            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div><h2 className="text-sm font-black text-[#26332F]">Active incidents</h2><p className="text-xs text-[#78847F]">Coordinated service interruptions.</p></div>
                <Link href="/operations/incidents" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link>
              </div>
              <div className="space-y-3 p-4">
                {incidents.length === 0 ? <p className="text-xs text-[#78847F]">No recorded incidents.</p> : incidents.map((row) => (
                  <div key={row.id} className="border-b border-[#F1F4F2] pb-3 last:border-0 last:pb-0">
                    <div className="flex flex-wrap gap-1.5"><Badge tone={operationsStatusTone(row.severity)}>{row.severity}</Badge><Badge tone={operationsStatusTone(row.status)}>{row.status}</Badge></div>
                    <p className="mt-1 text-xs font-bold text-[#26332F]">{row.title}</p>
                    <p className="mt-0.5 text-xs text-[#78847F]">{formatDate(row.createdAt)} · {formatRelative(row.createdAt)}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div><h2 className="text-sm font-black text-[#26332F]">Recent operations activity</h2><p className="text-xs text-[#78847F]">Audit visibility across teams.</p></div>
                <Link href="/operations/history" className="text-xs font-bold text-[#087E73] hover:underline">History</Link>
              </div>
              <div className="space-y-3 p-4">
                {history.length === 0 ? <p className="text-xs text-[#78847F]">No operations actions yet.</p> : history.map((entry) => (
                  <div key={entry.id} className="border-b border-[#F1F4F2] pb-3 last:border-0 last:pb-0">
                    <p className="text-xs font-bold text-[#26332F]">{operationsActionLabel(entry.action)}</p>
                    <p className="mt-0.5 text-xs text-[#78847F]">{entry.actorRole ?? "staff"} · {formatDate(entry.createdAt)} · {formatRelative(entry.createdAt)}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}

export default function OperationsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Overview /></Suspense>;
}
