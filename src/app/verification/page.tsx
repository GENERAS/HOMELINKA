import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession, sessionCan } from "@/lib/staff-auth";
import {
  formatRelative,
  loadAssignments,
  loadVerificationHistory,
  loadVerificationQueue,
  scopeLabel,
  verificationActionLabel,
  verificationSummary,
} from "@/lib/verification";

import { VerificationCaseRowCard } from "./case-row";
import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/verification");

  const [summary, queue, assignments, history] = await Promise.all([
    verificationSummary(session),
    loadVerificationQueue(session, { status: "open", limit: 6 }),
    loadAssignments(session, 4),
    loadVerificationHistory(session, 6),
  ]);
  const canReview = sessionCan(session, "verification.review");

  return (
    <>
      <PageHeader
        eyebrow="Verification command"
        title={`Good to see you, ${session.name.split(" ")[0]}`}
        description={`${scopeLabel(session)} · Review identity, landlord, organization, and property evidence.`}
        actions={
          <>
            <Link
              href="/verification/guidelines"
              className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964] hover:border-[#087E73]"
            >
              Guidelines
            </Link>
            <Link
              href="/verification/queue"
              className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62]"
            >
              Open case queue
            </Link>
          </>
        }
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          <Stat label="New" value={summary.submitted} href="/verification/queue?status=submitted" />
          <Stat
            label="In review"
            value={summary.underReview}
            href="/verification/queue?status=under_review"
          />
          <Stat
            label="Needs info"
            value={summary.infoRequested}
            href="/verification/queue?status=info_requested"
          />
          <Stat label="Assigned to me" value={summary.assignedToMe} href="/verification/assignments" />
          <Stat label="Decided today" value={summary.decidedToday} href="/verification/history" />
          <Stat label="Property checks" value={summary.propertyCases} href="/verification/queue" />
          <Stat label="Identity checks" value={summary.identityCases} href="/verification/queue" />
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div>
                  <h2 className="text-sm font-black text-[#26332F]">Oldest open cases</h2>
                  <p className="text-[11px] text-[#78847F]">
                    Work the queue in submission order unless a case is escalated.
                  </p>
                </div>
                <Link
                  href="/verification/queue"
                  className="text-[11px] font-bold text-[#087E73] hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="space-y-2 p-3">
                {queue.length === 0 ? (
                  <EmptyState
                    title="No open verification cases"
                    description="New identity and property submissions will appear here."
                    actionHref="/verification/history"
                    actionLabel="View decisions"
                  />
                ) : (
                  queue.map((row) => (
                    <VerificationCaseRowCard
                      key={row.id}
                      row={row}
                      staffId={session.staffId}
                      isBootstrap={session.isBootstrap}
                      canReview={canReview}
                    />
                  ))
                )}
              </div>
            </Card>

            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div>
                  <h2 className="text-sm font-black text-[#26332F]">Recent decisions</h2>
                  <p className="text-[11px] text-[#78847F]">
                    Verification actions from the audit trail.
                  </p>
                </div>
                <Link
                  href="/verification/history"
                  className="text-[11px] font-bold text-[#087E73] hover:underline"
                >
                  Full history
                </Link>
              </div>
              {history.length === 0 ? (
                <div className="p-3">
                  <EmptyState
                    title="No decisions recorded yet"
                    description="Approvals, rejections, and information requests will be logged here."
                  />
                </div>
              ) : (
                <ul className="divide-y divide-[#F1F4F2]">
                  {history.map((entry) => (
                    <li key={entry.id} className="px-4 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-[#26332F]">
                          {verificationActionLabel(entry.action)}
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
                <h2 className="text-sm font-black text-[#26332F]">My assignments</h2>
                <Badge tone="teal">{summary.assignedToMe}</Badge>
              </div>
              {assignments.length === 0 ? (
                <p className="mt-2 text-[11px] leading-5 text-[#78847F]">
                  Claim a case from the queue to keep your active workload visible.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {assignments.map((row) => (
                    <li key={row.id}>
                      <Link
                        href={`/verification/cases/${row.id}`}
                        className="block rounded-lg border border-[#F1F4F2] px-2.5 py-2 hover:border-[#087E73]"
                      >
                        <p className="truncate text-xs font-bold text-[#26332F]">
                          {row.listingTitle ??
                            row.organizationName ??
                            row.userName ??
                            "Verification case"}
                        </p>
                        <p className="text-[10px] text-[#9AA5A0]">
                          {row.evidenceSummary ?? "Awaiting review"}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Evidence checklist</h2>
              <ul className="mt-2 space-y-2 text-[11px] leading-5 text-[#5C6964]">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087E73]" />
                  Match the submitted name, phone, and national ID before approving identity.
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087E73]" />
                  Confirm the property address and ownership document against the listing.
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087E73]" />
                  Request more information instead of rejecting when the fix is straightforward.
                </li>
              </ul>
              <Link
                href="/verification/guidelines"
                className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
              >
                Read full guidelines
              </Link>
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}

export default function VerificationOverviewPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <Overview />
    </Suspense>
  );
}
