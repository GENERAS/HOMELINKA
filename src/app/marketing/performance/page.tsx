import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadCampaignPerformance, statusTone } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "../ui";

async function CampaignPerformance() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/performance");
  const { byProduct, revenueByProduct } = await loadCampaignPerformance();
  const totalSpend = byProduct.reduce((sum, row) => sum + row.spendRwf, 0);
  const totalPaidRwf = revenueByProduct.reduce((sum, row) => sum + row.paidRwf, 0);
  return (
    <>
      <PageHeader eyebrow="Campaigns" title="Campaign performance" description="Spend and paid billing signals by product key, placement, and status." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Campaign spend" value={`${totalSpend.toLocaleString()} RWF`} />
          <Stat label="Paid billing" value={`${totalPaidRwf.toLocaleString()} RWF`} />
          <Stat label="Product groups" value={byProduct.length} />
        </section>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Promotion campaigns</h2><p className="text-xs text-[#78847F]">Grouped by product, placement, and status.</p></div>
            <div className="space-y-2 p-3">{byProduct.length === 0 ? <EmptyState title="No campaign performance" description="Performance data appears once promotions are purchased." /> : byProduct.map((row, index) => (<div key={`${row.productKey}-${row.placement}-${row.status}-${index}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone="blue">{row.placement}</Badge><Badge tone={statusTone(row.status)}>{row.status}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.productKey}</p><p className="text-xs text-[#78847F]">{row.count} campaigns · {row.spendRwf.toLocaleString()} RWF</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Paid billing by product</h2><p className="text-xs text-[#78847F]">Completed transactions linked to product keys.</p></div>
            <div className="space-y-2 p-3">{revenueByProduct.length === 0 ? <EmptyState title="No paid billing" description="Paid billing rows appear here once transactions settle." /> : revenueByProduct.map((row, index) => (<div key={`${row.productKey ?? "none"}-${row.purpose}-${index}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.productKey ?? "General"}</p><p className="text-xs text-[#78847F]">{row.purpose} · {row.count} paid · {row.paidRwf.toLocaleString()} RWF</p></div>))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function PerformancePage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><CampaignPerformance /></Suspense>;
}
