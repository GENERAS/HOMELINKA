import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession, sessionCan } from "@/lib/staff-auth";
import {
  formatRelative,
  loadSupportAssignments,
  loadSupportHistory,
  loadSupportTickets,
  scopeLabel,
  supportActionLabel,
  supportSummary,
} from "@/lib/support";

import { SupportTicketRowCard } from "./ticket-row";
import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/support");

  const [summary, tickets, assignments, history] = await Promise.all([
    supportSummary(session),
    loadSupportTickets(session, { status: "open_status", limit: 6 }),
    loadSupportAssignments(session, 4),
    loadSupportHistory(session, 6),
  ]);
  const canAssign = sessionCan(session, "support.assign");

  return (
    <>
      <PageHeader
        eyebrow="Support command"
        title={`Good to see you, ${session.name.split(" ")[0]}`}
        description={`${scopeLabel(session)} · Handle landlord questions, payment issues, appeals, and account problems.`}
        actions={
          <>
            <Link
              href="/support/guidelines"
              className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] hover:border-[#087E73]"
            >
              Playbook
            </Link>
            <Link
              href="/support/queue"
              className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62]"
            >
              Open ticket queue
            </Link>
          </>
        }
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          <Stat label="Open" value={summary.open} href="/support/queue?status=open" />
          <Stat
            label="In progress"
            value={summary.inProgress}
            href="/support/queue?status=in_progress"
          />
          <Stat
            label="Waiting"
            value={summary.waiting}
            href="/support/queue?status=waiting"
          />
          <Stat label="Overdue" value={summary.overdue} href="/support/queue" />
          <Stat
            label="Assigned to me"
            value={summary.assignedToMe}
            href="/support/assignments"
          />
          <Stat label="High priority" value={summary.highPriority} />
          <Stat label="Resolved today" value={summary.resolvedToday} href="/support/history" />
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div>
                  <h2 className="text-sm font-black text-[#26332F]">Priority queue</h2>
                  <p className="text-[11px] text-[#78847F]">
                    Urgent and high-priority tickets first, then SLA due time.
                  </p>
                </div>
                <Link
                  href="/support/queue"
                  className="text-[11px] font-bold text-[#087E73] hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="space-y-2 p-3">
                {tickets.length === 0 ? (
                  <EmptyState
                    title="No open tickets"
                    description="New landlord support requests will appear here."
                    actionHref="/support/history"
                    actionLabel="View ticket history"
                  />
                ) : (
                  tickets.map((row) => (
                    <SupportTicketRowCard
                      key={row.id}
                      row={row}
                      staffId={session.staffId}
                      isBootstrap={session.isBootstrap}
                      canAssign={canAssign}
                    />
                  ))
                )}
              </div>
            </Card>

            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div>
                  <h2 className="text-sm font-black text-[#26332F]">Recent support activity</h2>
                  <p className="text-[11px] text-[#78847F]">
                    Replies, assignments, priority changes, and resolutions.
                  </p>
                </div>
                <Link
                  href="/support/history"
                  className="text-[11px] font-bold text-[#087E73] hover:underline"
                >
                  Full history
                </Link>
              </div>
              {history.length === 0 ? (
                <div className="p-3">
                  <EmptyState
                    title="No support activity yet"
                    description="Actions will be logged here as tickets are handled."
                  />
                </div>
              ) : (
                <ul className="divide-y divide-[#F1F4F2]">
                  {history.map((entry) => (
                    <li key={entry.id} className="px-4 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-[#26332F]">
                          {supportActionLabel(entry.action)}
                        </p>
                        <span className="shrink-0 text-[10px] text-[#9AA5A0]">
                          {formatRelative(entry.createdAt)}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-[#78847F]">
                        {entry.actor}
                        {entry.actorRole ? ` · ${entry.actorRole}` : ""}
                        {entry.reason ? ` · ${entry.reason}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <aside className="space-y-4">
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#26332F]">My tickets</h2>
                <Badge tone="teal">{summary.assignedToMe}</Badge>
              </div>
              {assignments.length === 0 ? (
                <p className="mt-2 text-[11px] leading-5 text-[#78847F]">
                  Claim a ticket from the queue to keep your active workload visible.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {assignments.map((row) => (
                    <li key={row.id}>
                      <Link
                        href={`/support/tickets/${row.id}`}
                        className="block rounded-lg border border-[#F1F4F2] px-2.5 py-2 hover:border-[#087E73]"
                      >
                        <p className="truncate text-xs font-bold text-[#26332F]">
                          {row.subject}
                        </p>
                        <p className="text-[10px] text-[#9AA5A0]">
                          {row.ticketNumber} · {row.priority}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Response standard</h2>
              <ul className="mt-2 space-y-2 text-[11px] leading-5 text-[#5C6964]">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087E73]" />
                  Acknowledge payment and appeal tickets quickly; they carry a shorter fuse.
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087E73]" />
                  Ask one clear question when you need more information.
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087E73]" />
                  Resolve only after the requester confirms the fix or the issue is verified.
                </li>
              </ul>
              <Link
                href="/support/guidelines"
                className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
              >
                Read support playbook
              </Link>
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}

export default function SupportOverviewPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <Overview />
    </Suspense>
  );
}
