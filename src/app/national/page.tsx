import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadMarketplaceActivity, loadNationalAlerts, loadProvincePerformance, nationalScopeLabel, nationalSummary } from "@/lib/national-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/national");
  const [summary, alerts, provinces, activity] = await Promise.all([
    nationalSummary(session),
    loadNationalAlerts(),
    loadProvincePerformance(),
    loadMarketplaceActivity(),
  ]);
  const attention = summary.openComplaints + summary.overdueSupport + summary.openIncidents + summary.pendingLocationIssues;
  return (
    <>
      <PageHeader eyebrow="National command" title={`Good to see you, ${session.name.split(" ")[0]}`} description={`${nationalScopeLabel(session)} - Nationwide marketplace health, provincial performance, policy, and escalations.`} actions={<><Link href="/national/reports" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Reports</Link><Link href="/national/notifications" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">View alerts</Link></>} />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="Attention required" value={attention} href="/national/notifications" />
          <Stat label="Provinces" value={summary.provinceCount} href="/national/provinces" />
          <Stat label="Districts" value={summary.districtCount} href="/national/districts" />
          <Stat label="Properties" value={summary.totalProperties} href="/national/activity" />
          <Stat label="Active landlords" value={summary.activeLandlords} href="/national/activity" />
        </section>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Province performance</h2><p className="text-xs text-[#78847F]">Listing volume and availability nationwide.</p></div><Link href="/national/provinces" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div>
              <div className="space-y-2 p-3">{provinces.length === 0 ? <EmptyState title="No province data" description="Province performance appears once listings exist." /> : provinces.map((row) => (<div key={row.provinceCode ?? ""} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center gap-1.5"><Badge tone="teal">{row.available} available</Badge><Badge tone="amber">{row.pending} pending</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.provinceName ?? `Province ${row.provinceCode ?? ""}`} · {row.total} total</p></div>))}</div>
            </Card>
            <Card className="p-0"><div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Latest marketplace activity</h2><p className="text-xs text-[#78847F]">Newest listings and searches.</p></div><Link href="/national/activity" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div>
              <div className="space-y-2 p-3">{activity.recentListings.length === 0 ? <EmptyState title="No recent listings" description="Listings appear here as landlords publish." /> : activity.recentListings.slice(0, 5).map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge>{row.status}</Badge>{row.provinceName && <Badge tone="blue">{row.provinceName}</Badge>}</div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="text-xs text-[#78847F]">{row.districtName ?? "District not set"} · {formatRelative(row.createdAt)}</p></div>))}</div>
            </Card>
          </div>
          <div className="space-y-5">
            <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">National health</h2><p className="text-xs text-[#78847F]">Key platform signals.</p></div><div className="space-y-3 p-4 text-xs"><div className="flex justify-between"><span className="text-[#78847F]">Available properties</span><span className="font-bold text-[#26332F]">{summary.availableProperties}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Pending properties</span><span className="font-bold text-[#26332F]">{summary.pendingProperties}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Open complaints</span><span className="font-bold text-[#26332F]">{summary.openComplaints}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Pending verification</span><span className="font-bold text-[#26332F]">{summary.pendingVerification}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Overdue support</span><span className="font-bold text-[#B83824]">{summary.overdueSupport}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Active staff</span><span className="font-bold text-[#26332F]">{summary.staffInScope}</span></div></div></Card>
            <Card className="p-0"><div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Notifications</h2><p className="text-xs text-[#78847F]">Latest items needing attention.</p></div><Link href="/national/notifications" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div><div className="space-y-3 p-4">{alerts.length === 0 ? <p className="text-xs text-[#78847F]">No alerts right now.</p> : alerts.slice(0, 6).map((row) => (<Link key={row.key} href={row.href} className="block border-b border-[#F1F4F2] pb-3 last:border-0 last:pb-0 hover:opacity-80"><div className="flex flex-wrap gap-1.5"><Badge tone={row.tone}>{row.tone === "coral" ? "urgent" : "attention"}</Badge></div><p className="mt-1 text-xs font-bold text-[#26332F]">{row.title}</p><p className="mt-0.5 text-xs text-[#78847F]">{row.detail} · {formatRelative(row.createdAt)}</p></Link>))}</div></Card>
          </div>
        </div>
      </div>
    </>
  );
}

export default function NationalPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Overview /></Suspense>;
}
