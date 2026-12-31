import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadConversionAnalytics } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Card, EmptyState, PageHeader, Stat } from "../ui";

async function ConversionAnalytics() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/conversion");
  const { funnel, zeroResultSearches, unlockRevenueRwf } = await loadConversionAnalytics();
  const [searches, views, saves, unlocks] = funnel.map((step) => step.value);
  const viewRate = searches > 0 ? Math.round((views / searches) * 100) : 0;
  const saveRate = views > 0 ? Math.round((saves / views) * 100) : 0;
  const unlockRate = saves > 0 ? Math.round((unlocks / saves) * 100) : 0;
  return (
    <>
      <PageHeader eyebrow="Insights" title="Conversion analytics" description="Aggregated funnel from search to paid contact unlock, using existing renter activity records." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="View / search" value={`${viewRate}%`} hint={`${searches.toLocaleString()} searches`} />
          <Stat label="Save / view" value={`${saveRate}%`} hint={`${views.toLocaleString()} views`} />
          <Stat label="Unlock / save" value={`${unlockRate}%`} hint={`${saves.toLocaleString()} saves`} />
          <Stat label="Unlock revenue" value={`${unlockRevenueRwf.toLocaleString()} RWF`} hint={`${unlocks.toLocaleString()} unlocks`} />
        </section>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Funnel stages</h2><p className="text-xs text-[#78847F]">Counts are not deduplicated across stages.</p></div>
          <div className="space-y-2 p-3">{funnel.every((step) => step.value === 0) ? <EmptyState title="No funnel activity" description="Funnel metrics appear as renters search, view, save, and unlock listings." /> : funnel.map((step) => (<div key={step.label} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex items-center justify-between"><p className="text-sm font-bold text-[#26332F]">{step.label}</p><p className="text-lg font-black text-[#087E73]">{step.value.toLocaleString()}</p></div><p className="text-xs text-[#78847F]">{step.detail}</p></div>))}</div>
        </Card>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Demand gap</h2><p className="text-xs text-[#78847F]">Zero-result searches indicate supply or location gaps.</p></div><div className="p-4 text-sm text-[#26332F]"><span className="font-black text-[#B83824]">{zeroResultSearches.toLocaleString()}</span> searches returned no results.</div></Card>
      </div>
    </>
  );
}

export default function ConversionPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><ConversionAnalytics /></Suspense>;
}
