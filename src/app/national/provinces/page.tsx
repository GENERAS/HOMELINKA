import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadProvincePerformance } from "@/lib/national-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Provinces() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/national/provinces");
  const rows = await loadProvincePerformance();
  return (
    <>
      <PageHeader eyebrow="National performance" title="Province performance" description="Listings, availability, and pending work by province." />
      <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Provinces</h2><p className="text-xs text-[#78847F]">Nationwide comparison.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No province data" description="Province performance appears once listings exist." /> : rows.map((row) => (<div key={row.provinceCode ?? ""} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold text-[#26332F]">{row.provinceName ?? `Province ${row.provinceCode ?? ""}`}</p><p className="text-xs text-[#78847F]">{row.total} total listings</p></div><div className="flex flex-wrap gap-1.5"><Badge tone="teal">{row.available} available</Badge><Badge tone="amber">{row.pending} pending</Badge><Badge>{row.rented} rented</Badge></div></div></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function NationalProvincesPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Provinces /></Suspense>;
}
