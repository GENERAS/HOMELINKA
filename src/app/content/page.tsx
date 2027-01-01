import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { contentScopeLabel, contentSummary, formatRelative, loadLocationCorrections, statusTone } from "@/lib/content-location";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/content");
  const [summary, corrections] = await Promise.all([contentSummary(), loadLocationCorrections()]);
  return (
    <>
      <PageHeader eyebrow="Content & locations" title={`Content overview, ${session.name.split(" ")[0]}`} description={`${contentScopeLabel(session)} - Rwanda location hierarchy, corrections, and content source signals.`} actions={<><Link href="/content/approvals" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Approvals</Link><Link href="/content/history" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">History</Link></>} />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="Provinces" value={summary.provinces} href="/content/provinces" />
          <Stat label="Districts" value={summary.districts} href="/content/districts" />
          <Stat label="Sectors" value={summary.sectors} href="/content/sectors" />
          <Stat label="Cells" value={summary.cells} href="/content/cells" />
          <Stat label="Villages" value={summary.villages} href="/content/villages" />
        </section>
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Pending corrections" value={summary.pendingCorrections} href="/content/approvals" />
          <Stat label="Pending approvals" value={summary.pendingApprovals} href="/content/approvals" />
          <Stat label="Landmarks" value={summary.landmarks} href="/content/landmarks" />
          <Stat label="Popular areas" value={summary.popularAreas} href="/content/popular-areas" />
        </section>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="p-0"><div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Recent location corrections</h2><p className="text-xs text-[#78847F]">Requested naming fixes for the Rwanda location hierarchy.</p></div><Link href="/content/approvals" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div>
            <div className="space-y-2 p-3">{corrections.length === 0 ? <EmptyState title="No location corrections" description="Correction requests appear here when submitted." /> : corrections.slice(0, 6).map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge tone="blue">{row.locationLevel}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.proposedName}</p><p className="text-xs text-[#78847F]">{row.currentName ? `Current: ${row.currentName} · ` : ""}Code {row.locationCode} · {formatRelative(row.createdAt)}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Content sources</h2><p className="text-xs text-[#78847F]">Current management mode.</p></div><div className="space-y-3 p-4 text-xs"><div className="flex justify-between gap-3"><span className="text-[#78847F]">Location hierarchy</span><span className="font-bold text-[#26332F]">Database</span></div><div className="flex justify-between gap-3"><span className="text-[#78847F]">Property types</span><span className="font-bold text-[#26332F]">Code constants</span></div><div className="flex justify-between gap-3"><span className="text-[#78847F]">FAQ / Help</span><span className="font-bold text-[#26332F]">Code content</span></div><div className="flex justify-between gap-3"><span className="text-[#78847F]">SEO metadata</span><span className="font-bold text-[#26332F]">Code routes</span></div><div className="flex justify-between gap-3"><span className="text-[#78847F]">Translations</span><span className="font-bold text-[#26332F]">Field defaults / copy</span></div><p className="pt-1 text-[#78847F]">Use Admin Console for location-correction review and system settings.</p></div></Card>
        </div>
      </div>
    </>
  );
}

export default function ContentPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Overview /></Suspense>;
}
