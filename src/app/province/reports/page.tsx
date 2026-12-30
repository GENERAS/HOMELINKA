import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadDistrictComparison } from "@/lib/province-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Reports() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/province/reports");
  const rows = await loadDistrictComparison(session);
  const totals = rows.reduce((acc, row) => ({ total: acc.total + row.total, available: acc.available + row.available, pending: acc.pending + row.pending, rented: acc.rented + row.rented }), { total: 0, available: 0, pending: 0, rented: 0 });
  return (
    <>
      <PageHeader eyebrow="Provincial reports" title="Regional property summary" description="Aggregated listing status by district within your province." />
      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Card><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">Total</p><p className="mt-1 text-2xl font-black text-[#26332F]">{totals.total}</p></Card><Card><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">Available</p><p className="mt-1 text-2xl font-black text-[#26332F]">{totals.available}</p></Card><Card><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">Pending</p><p className="mt-1 text-2xl font-black text-[#26332F]">{totals.pending}</p></Card><Card><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">Rented</p><p className="mt-1 text-2xl font-black text-[#26332F]">{totals.rented}</p></Card></div>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">District breakdown</h2><p className="text-xs text-[#78847F]">Status mix for provincial planning.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No provincial data" description="Reports appear once regional listings exist." /> : rows.map((row) => (<div key={`${row.provinceCode ?? ""}:${row.districtCode ?? ""}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold text-[#26332F]">{row.districtName ?? `District ${row.districtCode ?? ""}`}</p><p className="text-xs text-[#78847F]">{row.provinceName ?? `Province ${row.provinceCode ?? ""}`} · {row.total} total</p></div><div className="flex flex-wrap gap-1.5"><Badge tone="teal">{row.available} available</Badge><Badge tone="amber">{row.pending} pending</Badge><Badge>{row.rented} rented</Badge></div></div></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function ProvinceReportsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Reports /></Suspense>;
}
