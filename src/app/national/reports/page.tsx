import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadDistrictPerformance, loadProvincePerformance } from "@/lib/national-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Card, EmptyState, PageHeader, Stat } from "../ui";

async function Reports() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/national/reports");
  const [provinces, districts] = await Promise.all([loadProvincePerformance(), loadDistrictPerformance()]);
  const totals = provinces.reduce((acc, row) => ({ total: acc.total + row.total, available: acc.available + row.available, pending: acc.pending + row.pending, rented: acc.rented + row.rented }), { total: 0, available: 0, pending: 0, rented: 0 });
  return (
    <>
      <PageHeader eyebrow="National reports" title="Operational reports" description="Nationwide listing totals with province and district breakdowns." />
      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Stat label="Total" value={totals.total} /><Stat label="Available" value={totals.available} /><Stat label="Pending" value={totals.pending} /><Stat label="Rented" value={totals.rented} /></div>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">By province</h2><p className="text-xs text-[#78847F]">Provincial totals.</p></div>
          <div className="space-y-2 p-3">{provinces.length === 0 ? <EmptyState title="No provincial reports" description="Reports appear once listings exist." /> : provinces.map((row) => (<div key={row.provinceCode ?? ""} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.provinceName ?? `Province ${row.provinceCode ?? ""}`}</p><p className="text-xs text-[#78847F]">{row.total} total · {row.available} available · {row.pending} pending · {row.rented} rented</p></div>))}</div>
        </Card>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Top districts</h2><p className="text-xs text-[#78847F]">Up to 80 districts by listing count.</p></div>
          <div className="space-y-2 p-3">{districts.length === 0 ? <EmptyState title="No district reports" description="Reports appear once listings exist." /> : districts.map((row) => (<div key={`${row.provinceCode ?? ""}:${row.districtCode ?? ""}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.districtName ?? `District ${row.districtCode ?? ""}`}</p><p className="text-xs text-[#78847F]">{row.provinceName ?? `Province ${row.provinceCode ?? ""}`} · {row.total} total · {row.available} available · {row.pending} pending · {row.rented} rented</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function NationalReportsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Reports /></Suspense>;
}
