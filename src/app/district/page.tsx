import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { districtScopeLabel, districtSummary, formatRelative, loadDistrictAlerts, loadDistrictComplaints, loadDistrictProperties, statusTone } from "@/lib/district-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/district");
  const [summary, alerts, properties, complaints] = await Promise.all([
    districtSummary(session),
    loadDistrictAlerts(session, 6),
    loadDistrictProperties(session, 5),
    loadDistrictComplaints(session, 5),
  ]);
  const attention = summary.openComplaints + summary.overdueSupport + summary.openIncidents + summary.pendingLocationIssues;
  return (
    <>
      <PageHeader eyebrow="District command" title={`Good to see you, ${session.name.split(" ")[0]}`} description={`${districtScopeLabel(session)} - Monitor local properties, landlords, complaints, verification, and escalations.`} actions={<><Link href="/district/reports" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Reports</Link><Link href="/district/notifications" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">View alerts</Link></>} />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="Attention required" value={attention} href="/district/notifications" />
          <Stat label="Assigned properties" value={summary.totalProperties} href="/district/properties" />
          <Stat label="Open complaints" value={summary.openComplaints} href="/district/complaints" />
          <Stat label="Pending verification" value={summary.pendingVerification} href="/district/verification" />
          <Stat label="Active landlords" value={summary.activeLandlords} href="/district/landlords" />
        </section>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Recent district properties</h2><p className="text-xs text-[#78847F]">Latest listings in your assigned area.</p></div><Link href="/district/properties" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div>
              <div className="space-y-2 p-3">{properties.length === 0 ? <EmptyState title="No properties in scope" description="Listings assigned to this district will appear here." /> : properties.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge>{row.propertyType}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="truncate text-xs text-[#78847F]">{row.sectorName ?? row.districtName ?? "District"} · {row.landlordPhone} · {formatRelative(row.createdAt)}</p></div>))}</div>
            </Card>
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Local complaints</h2><p className="text-xs text-[#78847F]">Open reports from renters in this district.</p></div><Link href="/district/complaints" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div>
              <div className="space-y-2 p-3">{complaints.length === 0 ? <EmptyState title="No open complaints" description="Open renter reports in this district appear here." /> : complaints.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.adminStatus)}>{row.adminStatus}</Badge><Badge>{row.category}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.listingTitle ?? "Listing report"}</p><p className="truncate text-xs text-[#78847F]">{row.details || row.reason} · {formatRelative(row.createdAt)}</p></div>))}</div>
            </Card>
          </div>
          <div className="space-y-5">
            <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">District health</h2><p className="text-xs text-[#78847F]">Key local signals.</p></div><div className="space-y-3 p-4 text-xs"><div className="flex justify-between"><span className="text-[#78847F]">Available properties</span><span className="font-bold text-[#26332F]">{summary.availableProperties}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Pending properties</span><span className="font-bold text-[#26332F]">{summary.pendingProperties}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Overdue support</span><span className="font-bold text-[#B83824]">{summary.overdueSupport}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Open incidents</span><span className="font-bold text-[#26332F]">{summary.openIncidents}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Location issues</span><span className="font-bold text-[#26332F]">{summary.pendingLocationIssues}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Staff in scope</span><span className="font-bold text-[#26332F]">{summary.staffInScope}</span></div></div></Card>
            <Card className="p-0"><div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Notifications</h2><p className="text-xs text-[#78847F]">Latest items needing attention.</p></div><Link href="/district/notifications" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div><div className="space-y-3 p-4">{alerts.length === 0 ? <p className="text-xs text-[#78847F]">No alerts right now.</p> : alerts.map((row) => (<Link key={row.key} href={row.href} className="block border-b border-[#F1F4F2] pb-3 last:border-0 last:pb-0 hover:opacity-80"><div className="flex flex-wrap gap-1.5"><Badge tone={row.tone}>{row.tone === "coral" ? "urgent" : "attention"}</Badge></div><p className="mt-1 text-xs font-bold text-[#26332F]">{row.title}</p><p className="mt-0.5 text-xs text-[#78847F]">{row.detail} · {formatRelative(row.createdAt)}</p></Link>))}</div></Card>
          </div>
        </div>
      </div>
    </>
  );
}

export default function DistrictPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Overview /></Suspense>;
}
