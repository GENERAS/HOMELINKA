import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadProvinceComplaints, statusTone } from "@/lib/province-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Complaints() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/province/complaints");
  const rows = await loadProvinceComplaints(session, 60);
  return (
    <>
      <PageHeader eyebrow="Regional complaints" title="Complaints" description="Open renter reports across districts in your province." />
      <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Open complaints</h2><p className="text-xs text-[#78847F]">Review details and route urgent cases.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No open complaints" description="Open reports in your province appear here." /> : rows.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.adminStatus)}>{row.adminStatus}</Badge><Badge>{row.category}</Badge>{row.districtName && <Badge tone="blue">{row.districtName}</Badge>}</div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.listingTitle ?? "Listing report"}</p><p className="mt-0.5 text-xs text-[#78847F]">{row.reason}{row.details ? ` - ${row.details}` : ""} · {formatRelative(row.createdAt)}</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function ProvinceComplaintsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Complaints /></Suspense>;
}
