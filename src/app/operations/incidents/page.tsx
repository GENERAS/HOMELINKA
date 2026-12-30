import { and, desc, eq, lt, or } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { listings, supportTickets, systemErrors } from "@/db/schema";
import { listingScopeCondition } from "@/lib/access-scope";
import { formatDate, formatRelative, loadOperationsIncidents, operationsStatusTone, operationsSummary } from "@/lib/operations";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Incidents() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/operations");

  const scope = listingScopeCondition(session);
  const canViewSupport = sessionCan(session, "support.view");
  const [summary, incidents, errors, slaRows] = await Promise.all([
    operationsSummary(session),
    loadOperationsIncidents(session, 20),
    db.select({
      id: systemErrors.id,
      title: systemErrors.title,
      category: systemErrors.category,
      severity: systemErrors.severity,
      occurrenceCount: systemErrors.occurrenceCount,
      affectedUsersCount: systemErrors.affectedUsersCount,
      lastSeenAt: systemErrors.lastSeenAt,
    }).from(systemErrors).where(eq(systemErrors.status, "open")).orderBy(desc(systemErrors.lastSeenAt)).limit(10),
    canViewSupport
      ? db.select({
          id: supportTickets.id,
          ticketNumber: supportTickets.ticketNumber,
          subject: supportTickets.subject,
          priority: supportTickets.priority,
          status: supportTickets.status,
          slaDueAt: supportTickets.slaDueAt,
          createdAt: supportTickets.createdAt,
        }).from(supportTickets)
          .leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(and(eq(supportTickets.status, "open"), or(lt(supportTickets.slaDueAt, new Date()), eq(supportTickets.priority, "high")), scope))
          .orderBy(desc(supportTickets.createdAt))
          .limit(15)
      : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Incident coordination"
        title="Incidents, alerts, and service levels"
        description="Monitor active disruptions, SLA breaches, and recurring system errors."
        actions={<>
          <Link href="/admin?tab=incidents" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Incident register</Link>
        </>}
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Open incidents" value={summary.openIncidents} />
          <Stat label="Open system errors" value={summary.openSystemErrors} />
          <Stat label="Overdue tickets" value={summary.overdueSupport} />
          <Stat label="High-priority escalations" value={summary.escalatedSupport} />
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0">
            <div className="border-b border-[#F1F4F2] px-4 py-3">
              <h2 className="text-sm font-black text-[#26332F]">Coordinated incidents</h2>
              <p className="text-xs text-[#78847F]">Platform incidents tracked by severity and status.</p>
            </div>
            <div className="space-y-2 p-3">
              {incidents.length === 0 ? <EmptyState title="No incidents" description="Recorded service incidents appear here." /> : incidents.map((row) => (
                <div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                  <div className="flex flex-wrap gap-1.5"><Badge tone={operationsStatusTone(row.severity)}>{row.severity}</Badge><Badge tone={operationsStatusTone(row.status)}>{row.status}</Badge></div>
                  <p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p>
                  <p className="text-xs text-[#78847F]">{row.affectedArea ?? "Platform-wide"}{row.assignedName ? ` · Assigned ${row.assignedName}` : ""} · {formatRelative(row.createdAt)}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-0">
            <div className="border-b border-[#F1F4F2] px-4 py-3">
              <h2 className="text-sm font-black text-[#26332F]">SLA breaches and escalations</h2>
              <p className="text-xs text-[#78847F]">Open tickets past due or flagged high priority.</p>
            </div>
            <div className="space-y-2 p-3">
              {slaRows.length === 0 ? <EmptyState title="No SLA breaches" description="Overdue and high-priority tickets appear here." /> : slaRows.map((row) => {
                const overdue = Boolean(row.slaDueAt && row.slaDueAt < new Date());
                return (
                  <Link key={row.id} href="/operations/queues?tab=support" className="block rounded-xl border border-[#E5EAE7] bg-white p-3 hover:border-[#087E73]">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={overdue ? "coral" : "amber"}>{overdue ? "overdue" : "high priority"}</Badge>
                      <Badge>{row.ticketNumber}</Badge>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#26332F]">{row.subject}</p>
                    <p className="text-xs text-[#78847F]">{row.slaDueAt ? `Due ${formatDate(row.slaDueAt, true)}` : "No SLA deadline"} · {formatRelative(row.createdAt)}</p>
                  </Link>
                );
              })}
            </div>
          </Card>
        </div>

        <Card className="p-0">
          <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
            <div><h2 className="text-sm font-black text-[#26332F]">Operational alerts: recurring system errors</h2><p className="text-xs text-[#78847F]">Open fingerprints with the most recent impact.</p></div>
            <Link href="/admin?tab=system-health" className="text-xs font-bold text-[#087E73] hover:underline">System health</Link>
          </div>
          <div className="space-y-2 p-3">
            {errors.length === 0 ? <p className="p-2 text-xs text-[#78847F]">No open system errors.</p> : errors.map((row) => (
              <div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                <div className="flex flex-wrap gap-1.5"><Badge tone={operationsStatusTone(row.severity)}>{row.severity}</Badge><Badge>{row.category}</Badge></div>
                <p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p>
                <p className="text-xs text-[#78847F]">{row.occurrenceCount} occurrences · {row.affectedUsersCount} affected users · {formatRelative(row.lastSeenAt)}</p>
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

export default function OperationsIncidentsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Incidents /></Suspense>;
}
