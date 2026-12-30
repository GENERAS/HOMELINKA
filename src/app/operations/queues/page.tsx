import { eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { staff } from "@/db/schema";
import { hasNationalScope } from "@/lib/access-scope";
import { formatRelative, loadOperationsQueues, operationsStatusTone, operationsSummary } from "@/lib/operations";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

import { QuickAssignForm } from "../operations-actions";
import { Badge, Card, EmptyState, FilterLink, PageHeader } from "../ui";

type Tab = "all" | "moderation" | "verification" | "support" | "reports";

async function Queues({ tab }: { tab: Tab }) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/operations");

  const [summary, queues, staffOptions] = await Promise.all([
    operationsSummary(session),
    loadOperationsQueues(session, 60),
    sessionCan(session, "staff.view")
      ? db.select({ id: staff.id, name: staff.name }).from(staff).where(eq(staff.isActive, true)).orderBy(staff.name)
      : Promise.resolve([]),
  ]);

  const filtered = tab === "all" ? queues : queues.filter((item) => item.kind === tab);
  const national = hasNationalScope(session);
  const canAssignModeration = sessionCan(session, "properties.view") && national;
  const canAssignVerification = sessionCan(session, "verification.view") && national;
  const canAssignSupport = sessionCan(session, "support.assign");

  return (
    <>
      <PageHeader
        eyebrow="Queue monitoring"
        title="Department queues and handoffs"
        description="Track pending moderation, verification, support, and report work in your assigned scope."
        actions={<>
          <Link href="/operations/workload" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Staff workload</Link>
        </>}
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Stat label="Pending moderation" value={summary.pendingModeration} />
          <Stat label="Pending verification" value={summary.pendingVerification} />
          <Stat label="Open support" value={summary.openSupport} />
          <Stat label="Overdue tickets" value={summary.overdueSupport} />
          <Stat label="Escalated tickets" value={summary.escalatedSupport} />
        </section>

        <div className="flex flex-wrap gap-2">
          {(["all", "moderation", "verification", "support", "reports"] as Tab[]).map((value) => (
            <FilterLink key={value} href={`/operations/queues?tab=${value}`} active={tab === value}>
              {value === "all" ? "All queues" : value[0].toUpperCase() + value.slice(1)}
            </FilterLink>
          ))}
        </div>

        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3">
            <h2 className="text-sm font-black text-[#26332F]">{tab === "all" ? "All active items" : `${tab} queue`}</h2>
            <p className="text-xs text-[#78847F]">Cross-department handoffs and assignment controls.</p>
          </div>
          <div className="space-y-2 p-3">
            {filtered.length === 0 ? <EmptyState title="Nothing waiting here" description="This queue has no open items in your scope." /> : filtered.map((row) => (
              <div key={row.key} className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={row.overdue ? "coral" : operationsStatusTone(row.status)}>{row.overdue ? "overdue" : row.status}</Badge>
                  <Badge tone="blue">{row.kind}</Badge>
                  {row.priority === "high" && <Badge tone="coral">escalated</Badge>}
                  {row.assignedName && <Badge>Assigned {row.assignedName}</Badge>}
                </div>
                <p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p>
                <p className="truncate text-xs text-[#78847F]">{row.detail} · {formatRelative(row.createdAt)}</p>
                {staffOptions.length > 0 && (
                  <div className="mt-2">
                    {row.kind === "support" && canAssignSupport && (
                      <QuickAssignForm action="support_assign" caseId={row.key.slice("support:".length)} staffOptions={staffOptions} />
                    )}
                    {row.kind === "moderation" && canAssignModeration && (
                      <QuickAssignForm action="moderation_assign" caseId={row.key.slice("moderation:".length)} staffOptions={staffOptions} />
                    )}
                    {row.kind === "verification" && canAssignVerification && (
                      <QuickAssignForm action="verification_assign" caseId={row.key.slice("verification:".length)} staffOptions={staffOptions} />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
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

export default async function OperationsQueuesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const active: Tab = ["all", "moderation", "verification", "support", "reports"].includes(tab ?? "")
    ? (tab as Tab)
    : "all";
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Queues tab={active} /></Suspense>;
}
