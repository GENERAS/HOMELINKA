import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadCampaigns, loadConversionAnalytics, marketingScopeLabel, marketingSummary, statusTone } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing");
  const [summary, campaigns, conversion] = await Promise.all([
    marketingSummary(session),
    loadCampaigns(),
    loadConversionAnalytics(),
  ]);
  return (
    <>
      <PageHeader eyebrow="Marketing & growth" title={`Growth overview, ${session.name.split(" ")[0]}`} description={`${marketingScopeLabel(session)} - Read-only acquisition, promotion, conversion, and consent signals.`} actions={<><Link href="/marketing/conversion" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Conversion</Link><Link href="/marketing/reports" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Reports</Link></>} />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Properties" value={summary.totalListings} hint={`${summary.availableListings} available`} href="/marketing/landlords" />
          <Stat label="Searches (30d)" value={summary.searches30d} hint={`Avg ${summary.averageResults} results`} href="/marketing/landing-pages" />
          <Stat label="Active campaigns" value={summary.activeCampaigns} href="/marketing/campaigns" />
          <Stat label="Campaign spend" value={`${summary.campaignSpendRwf.toLocaleString()} RWF`} href="/marketing/performance" />
          <Stat label="Seekers" value={summary.seekersCount} hint={`${summary.activeAreaAlerts} active area alerts`} href="/marketing/renters" />
          <Stat label="Paid unlocks (30d)" value={summary.paidUnlocks30d} href="/marketing/conversion" />
        </section>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Conversion funnel</h2><p className="text-xs text-[#78847F]">Aggregated platform activity without personal identifiers.</p></div><Link href="/marketing/conversion" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div>
              <div className="grid gap-2 p-3 sm:grid-cols-2">{conversion.funnel.map((step) => (<div key={step.label} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">{step.label}</p><p className="mt-1 text-xl font-black text-[#26332F]">{step.value.toLocaleString()}</p><p className="text-xs text-[#78847F]">{step.detail}</p></div>))}</div>
            </Card>
            <Card className="p-0"><div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3"><div><h2 className="text-sm font-black text-[#26332F]">Latest campaigns</h2><p className="text-xs text-[#78847F]">Paid promotions and placements.</p></div><Link href="/marketing/campaigns" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link></div>
              <div className="space-y-2 p-3">{campaigns.length === 0 ? <EmptyState title="No campaigns yet" description="Campaigns appear here once landlords purchase featured placements." /> : campaigns.slice(0, 5).map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge tone="blue">{row.placement}</Badge>{row.labelled && <Badge tone="teal">labelled</Badge>}</div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.listingTitle}</p><p className="text-xs text-[#78847F]">{row.productKey} · {row.amountRwf.toLocaleString()} RWF · {formatRelative(row.createdAt)}</p></div>))}</div>
            </Card>
          </div>
          <div className="space-y-5">
            <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Growth health</h2><p className="text-xs text-[#78847F]">Key platform signals.</p></div><div className="space-y-3 p-4 text-xs"><div className="flex justify-between"><span className="text-[#78847F]">Saved searches</span><span className="font-bold text-[#26332F]">{summary.savedSearchesCount}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Zero-result searches</span><span className="font-bold text-[#B83824]">{conversion.zeroResultSearches}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Unlock revenue</span><span className="font-bold text-[#26332F]">{conversion.unlockRevenueRwf.toLocaleString()} RWF</span></div><div className="flex justify-between"><span className="text-[#78847F]">Announcements sent</span><span className="font-bold text-[#26332F]">{summary.announcementsSent}</span></div><div className="flex justify-between"><span className="text-[#78847F]">Terms acceptances</span><span className="font-bold text-[#26332F]">{summary.termsAcceptancesCount}</span></div></div></Card>
            <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Workspace scope</h2><p className="text-xs text-[#78847F]">This dashboard is read-only.</p></div><div className="space-y-2 p-4 text-xs"><p className="text-[#78847F]">Growth analytics and export permissions only; no account, pricing, or campaign changes are available here.</p><Link href="/marketing/guidelines" className="inline-flex min-h-8 items-center font-bold text-[#087E73] hover:underline">Read the playbook</Link></div></Card>
          </div>
        </div>
      </div>
    </>
  );
}

export default function MarketingPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Overview /></Suspense>;
}
