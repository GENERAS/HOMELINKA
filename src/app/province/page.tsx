import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadDistrictComparison, loadProvinceAlerts, provinceScopeLabel, provinceSummary } from "@/lib/province-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/province");
  const [summary, alerts, districts] = await Promise.all([
    provinceSummary(session),
    loadProvinceAlerts(session, 6),
    loadDistrictComparison(session),
  ]);
  const attention = summary.openComplaints + summary.overdueSupport + summary.openIncidents + summary.pendingLocationIssues;
  return (
    <>
      <PageHeader eyebrow="Province command" title={`Good to see you, ${session.name.split(" ")[0]}`} description={`${provinceScopeLabel(session)} - Compare districts, monitor regional activity, and oversee district administrators.`} actions={<><Link href="/province/reports" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Reports</Link><Link href="/province/notifications" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">View alerts</Link></>} />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="Attention required" value={attention} href="/province/notifications" />
          <Stat label="Districts in scope" value={summary.districtCount} href="/province/districts" />
          <Stat label="Regional properties" value={summary.totalProperties} href="/province/properties" />
          <Stat label="Open complaints" value={summary.openComplaints} href="/province/complaints" />
          <Stat label="District admins" value={summary.districtAdminsInScope} href="/province/staff" />
        </section>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">District comparisons</h2><p className="text-xs text-[#78847F]">Listings by district across your province.</p></div><Link href="/province/districts" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div>
              <div className="space-y-2 p-3">{districts.length === 0 ? <EmptyState title="No district data" description="District comparisons appear once regional listings exist." /> : districts.slice(0, 6).map((row) => (<div key={`${row.provinceCode ?? ""}:${row.districtCode ?? ""}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center gap-1.5"><Badge tone="blue">{row.districtName ?? `District ${row.districtCode ?? ""}`}</Badge><Badge tone="teal">{row.available} available</Badge><Badge tone="amber">{row.pending} pending</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.provinceName ?? `Province ${row.provinceCode ?? ""}`} · {row.total} total</p></div>))}</div>
            </Card>
            <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Regional health</h2><p className="text-xs text-[#78847F]">Key provincial signals.</p></div><div className="space-y-3 p-4 text-xs"><div className="flex justify-between"><span className="text-[#78847F]">Available properties</span><span className="font-bold text-[#26332F]">{summary.availableProperties}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Pending properties</span><span className="font-bold text-[#26332F]">{summary.pendingProperties}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Pending verification</span><span className="font-bold text-[#26332F]">{summary.pendingVerification}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Overdue support</span><span className="font-bold text-[#B83824]">{summary.overdueSupport}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Active landlords</span><span className="font-bold text-[#26332F]">{summary.activeLandlords}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Pending location issues</span><span className="font-bold text-[#26332F]">{summary.pendingLocationIssues}</span></div></div></Card>
          </div>
          <div className="space-y-5">
            <Card className="p-0"><div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Notifications</h2><p className="text-xs text-[#78847F]">Latest items needing attention.</p></div><Link href="/province/notifications" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div><div className="space-y-3 p-4">{alerts.length === 0 ? <p className="text-xs text-[#78847F]">No alerts right now.</p> : alerts.map((row) => (<Link key={row.key} href={row.href} className="block border-b border-[#F1F4F2] pb-3 last:border-0 last:pb-0 hover:opacity-80"><div className="flex flex-wrap gap-1.5"><Badge tone={row.tone}>{row.tone === "coral" ? "urgent" : "attention"}</Badge></div><p className="mt-1 text-xs font-bold text-[#26332F]">{row.title}</p><p className="mt-0.5 text-xs text-[#78847F]">{row.detail} · {formatRelative(row.createdAt)}</p></Link>))}</div></Card>
          </div>
        </div>
      </div>
    </>
  );
}

export default function ProvincePage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Overview /></Suspense>;
}
