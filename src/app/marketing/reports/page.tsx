import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadCampaignReports } from "@/lib/marketing";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

import { Card, EmptyState, PageHeader } from "../ui";

async function CampaignReports() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/reports");
  const { monthlyCampaigns, monthlyBilling, topPlacement } = await loadCampaignReports();
  const canExport = sessionCan(session, "analytics.export");
  return (
    <>
      <PageHeader eyebrow="Reporting" title="Campaign reporting" description="Monthly spend, billing, and placement summaries for growth review." actions={canExport ? <Link href="/api/admin/export?type=properties" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Export properties CSV</Link> : undefined} />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Monthly campaign activity</h2><p className="text-xs text-[#78847F]">Campaigns created per month and total value.</p></div>
            <div className="space-y-2 p-3">{monthlyCampaigns.length === 0 ? <EmptyState title="No monthly data" description="Monthly campaign summaries appear after promotions are created." /> : monthlyCampaigns.map((row) => (<div key={row.month} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><div><p className="text-sm font-bold text-[#26332F]">{row.month}</p><p className="text-xs text-[#78847F]">{row.count} campaigns</p></div><p className="text-sm font-black text-[#087E73]">{row.spendRwf.toLocaleString()} RWF</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Placement summary</h2><p className="text-xs text-[#78847F]">Spend by promotion placement.</p></div>
            <div className="space-y-2 p-3">{topPlacement.length === 0 ? <EmptyState title="No placement data" description="Placements appear once campaigns exist." /> : topPlacement.map((row) => (<div key={row.placement} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><div><p className="text-sm font-bold text-[#26332F]">{row.placement}</p><p className="text-xs text-[#78847F]">{row.count} campaigns</p></div><p className="text-sm font-black text-[#087E73]">{row.spendRwf.toLocaleString()} RWF</p></div>))}</div>
          </Card>
        </div>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Monthly paid billing by product</h2><p className="text-xs text-[#78847F]">Completed transaction value by product key.</p></div>
          <div className="space-y-2 p-3">{monthlyBilling.length === 0 ? <EmptyState title="No paid billing" description="Billing summaries appear after payments are settled." /> : monthlyBilling.map((row, index) => (<div key={`${row.month}-${row.productKey ?? "none"}-${index}`} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><div><p className="text-sm font-bold text-[#26332F]">{row.month} · {row.productKey ?? "General"}</p><p className="text-xs text-[#78847F]">{row.count} transactions</p></div><p className="text-sm font-black text-[#087E73]">{row.paidRwf.toLocaleString()} RWF</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function ReportsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><CampaignReports /></Suspense>;
}
