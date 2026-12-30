import { and, eq, gte, sql } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { listings, moderationCases, supportTickets, verificationCases } from "@/db/schema";
import { listingScopeCondition } from "@/lib/access-scope";
import { formatDate, loadRegionalPerformance, operationsScopeLabel, operationsSummary, sevenDayWindow } from "@/lib/operations";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

type TrendPoint = { day: string; listings: number; moderation: number; verification: number; tickets: number };

async function Reports() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/operations");
  if (!sessionCan(session, "analytics.view")) redirect("/operations");

  const scope = listingScopeCondition(session);
  const { weekStart, days } = sevenDayWindow();
  const permissions = {
    properties: sessionCan(session, "properties.view"),
    verification: sessionCan(session, "verification.view"),
    support: sessionCan(session, "support.view"),
  };

  const [summary, regions, listingTrend, moderationTrend, verificationTrend, ticketTrend] = await Promise.all([
    operationsSummary(session),
    loadRegionalPerformance(session),
    permissions.properties
      ? db.select({ day: sql<string>`to_char(${listings.createdAt}, 'YYYY-MM-DD')`, value: sql<number>`count(*)::int` })
          .from(listings).where(and(gte(listings.createdAt, weekStart), scope))
          .groupBy(sql`to_char(${listings.createdAt}, 'YYYY-MM-DD')`)
      : Promise.resolve([]),
    permissions.properties
      ? db.select({ day: sql<string>`to_char(${moderationCases.createdAt}, 'YYYY-MM-DD')`, value: sql<number>`count(*)::int` })
          .from(moderationCases).innerJoin(listings, eq(moderationCases.listingId, listings.id))
          .where(and(gte(moderationCases.createdAt, weekStart), scope))
          .groupBy(sql`to_char(${moderationCases.createdAt}, 'YYYY-MM-DD')`)
      : Promise.resolve([]),
    permissions.verification
      ? db.select({ day: sql<string>`to_char(${verificationCases.createdAt}, 'YYYY-MM-DD')`, value: sql<number>`count(*)::int` })
          .from(verificationCases).leftJoin(listings, eq(verificationCases.listingId, listings.id))
          .where(and(gte(verificationCases.createdAt, weekStart), scope))
          .groupBy(sql`to_char(${verificationCases.createdAt}, 'YYYY-MM-DD')`)
      : Promise.resolve([]),
    permissions.support
      ? db.select({ day: sql<string>`to_char(${supportTickets.createdAt}, 'YYYY-MM-DD')`, value: sql<number>`count(*)::int` })
          .from(supportTickets).leftJoin(listings, eq(supportTickets.listingId, listings.id))
          .where(and(gte(supportTickets.createdAt, weekStart), scope))
          .groupBy(sql`to_char(${supportTickets.createdAt}, 'YYYY-MM-DD')`)
      : Promise.resolve([]),
  ]);

  const values = (rows: { day: string; value: number }[]) => new Map(rows.map((row) => [row.day, row.value]));
  const listingsMap = values(listingTrend);
  const moderationMap = values(moderationTrend);
  const verificationMap = values(verificationTrend);
  const ticketsMap = values(ticketTrend);
  const trend: TrendPoint[] = days.map((day) => ({
    day,
    listings: listingsMap.get(day) ?? 0,
    moderation: moderationMap.get(day) ?? 0,
    verification: verificationMap.get(day) ?? 0,
    tickets: ticketsMap.get(day) ?? 0,
  }));

  return (
    <>
      <PageHeader
        eyebrow="Operational intelligence"
        title="Reports and marketplace health"
        description={`${operationsScopeLabel(session)} - Daily throughput by department, listing coverage, and regional balance.`}
        actions={<>
          <Link href="/operations/history" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Audit history</Link>
          <Link href="/operations" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Overview</Link>
        </>}
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Available listings" value={summary.availableListings} />
          <Stat label="Pending moderation" value={summary.pendingModeration} />
          <Stat label="Pending verification" value={summary.pendingVerification} />
          <Stat label="Open support" value={summary.openSupport} />
          <Stat label="Open reports" value={summary.openReports} />
          <Stat label="24h decisions" value={summary.moderationDecisions24h + summary.verificationDecisions24h + summary.resolvedTickets24h} />
        </section>

        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3">
            <h2 className="text-sm font-black text-[#26332F]">7-day department throughput</h2>
            <p className="text-xs text-[#78847F]">New listings and queue activity by day.</p>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="border-b border-[#E5EAE7] text-[#9AA5A0]">
                <tr><th className="pb-2 font-bold uppercase tracking-wider">Day</th><th className="pb-2 font-bold uppercase tracking-wider">Listings</th><th className="pb-2 font-bold uppercase tracking-wider">Moderation</th><th className="pb-2 font-bold uppercase tracking-wider">Verification</th><th className="pb-2 font-bold uppercase tracking-wider">Support</th></tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F2]">
                {trend.map((row) => (
                  <tr key={row.day}>
                    <td className="py-2 font-bold text-[#26332F]">{formatDate(row.day)}</td>
                    <td className="py-2 text-[#5C6964]">{row.listings}</td>
                    <td className="py-2 text-[#5C6964]">{row.moderation}</td>
                    <td className="py-2 text-[#5C6964]">{row.verification}</td>
                    <td className="py-2 text-[#5C6964]">{row.tickets}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0">
            <div className="border-b border-[#F1F4F2] px-4 py-3">
              <h2 className="text-sm font-black text-[#26332F]">Regional performance</h2>
              <p className="text-xs text-[#78847F]">Listing distribution and live share by district.</p>
            </div>
            <div className="space-y-2 p-3">
              {regions.length === 0 ? <EmptyState title="No regional data" description="Listings in your scope appear here." /> : regions.map((row, index) => (
                <div key={`${row.province}-${row.district}-${index}`} className="flex items-center justify-between gap-2 rounded-xl border border-[#E5EAE7] bg-white px-3 py-2">
                  <div className="min-w-0"><p className="truncate text-xs font-bold text-[#26332F]">{row.district ?? "Unknown district"}</p><p className="truncate text-xs text-[#9AA5A0]">{row.province ?? "Unknown province"}</p></div>
                  <div className="flex items-center gap-1.5"><Badge tone="teal">{row.available} live</Badge><Badge tone="amber">{row.pending} pending</Badge><Badge>{row.total} total</Badge></div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">Department performance</h2>
            <p className="mt-0.5 text-xs text-[#78847F]">Last 24 hours and current backlog.</p>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between border-b border-[#F1F4F2] pb-2"><span className="text-[#78847F]">Moderation: 24h decisions / pending</span><span className="font-bold text-[#26332F]">{summary.moderationDecisions24h} / {summary.pendingModeration}</span></div>
              <div className="flex justify-between border-b border-[#F1F4F2] pb-2"><span className="text-[#78847F]">Verification: 24h decisions / pending</span><span className="font-bold text-[#26332F]">{summary.verificationDecisions24h} / {summary.pendingVerification}</span></div>
              <div className="flex justify-between border-b border-[#F1F4F2] pb-2"><span className="text-[#78847F]">Support: 24h resolved / open</span><span className="font-bold text-[#26332F]">{summary.resolvedTickets24h} / {summary.openSupport}</span></div>
              <div className="flex justify-between border-b border-[#F1F4F2] pb-2"><span className="text-[#78847F]">SLA: overdue / escalated</span><span className="font-bold text-[#B83824]">{summary.overdueSupport} / {summary.escalatedSupport}</span></div>
              <div className="flex justify-between"><span className="text-[#78847F]">Reliability: open errors / incidents</span><span className="font-bold text-[#26332F]">{summary.openSystemErrors} / {summary.openIncidents}</span></div>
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

export default function OperationsReportsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Reports /></Suspense>;
}
