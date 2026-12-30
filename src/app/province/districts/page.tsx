import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadDistrictComparison, provinceDistrictRows } from "@/lib/province-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Districts() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/province/districts");
  const [rows, catalog] = await Promise.all([loadDistrictComparison(session), provinceDistrictRows(session)]);
  const stats = new Map(rows.map((row) => [row.districtCode, row]));
  return (
    <>
      <PageHeader eyebrow="Province comparisons" title="District comparisons" description="Compare listing volume, availability, and pending work across districts in your province." />
      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Listing activity by district</h2><p className="text-xs text-[#78847F]">Grouped from properties in your geographic scope.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No district comparisons" description="Comparisons appear once regional listings exist." /> : rows.map((row) => (<div key={`${row.provinceCode ?? ""}:${row.districtCode ?? ""}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold text-[#26332F]">{row.districtName ?? `District ${row.districtCode ?? ""}`}</p><p className="text-xs text-[#78847F]">{row.provinceName ?? `Province ${row.provinceCode ?? ""}`} · {row.total} total</p></div><div className="flex flex-wrap gap-1.5"><Badge tone="teal">{row.available} available</Badge><Badge tone="amber">{row.pending} pending</Badge><Badge>{row.rented} rented</Badge></div></div></div>))}</div>
        </Card>
        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">District directory</h2><p className="text-xs text-[#78847F]">All known districts in scope, including those without listings yet.</p></div>
          <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">{catalog.length === 0 ? <EmptyState title="No districts in scope" description="Assign a province scope to see district coverage." /> : catalog.map((row) => { const stat = stats.get(row.code); return <div key={row.code} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.name}</p><p className="text-xs text-[#78847F]">District {row.code} · {stat ? `${stat.total} listings` : "No listings yet"}</p></div>; })}</div>
        </Card>
      </div>
    </>
  );
}

export default function ProvinceDistrictsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Districts /></Suspense>;
}

