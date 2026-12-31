import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadRenterAcquisition } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "../ui";

async function RenterAcquisition() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/renters");
  const { demand, savedSearches, alertZones, monthlySearches, monthlySeekers } = await loadRenterAcquisition();
  return (
    <>
      <PageHeader eyebrow="Acquisition" title="Renter acquisition" description="Demand-side growth from aggregated seeker profiles, saved searches, area alerts, and search activity." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Stat label="Seeker profiles" value={demand.seekers} hint={`${demand.withEmail} with email`} />
          <Stat label="Credited seekers" value={demand.withCredits} />
          <Stat label="Saved searches" value={savedSearches.reduce((sum, row) => sum + row.count, 0)} />
          <Stat label="Area alert zones" value={alertZones.reduce((sum, row) => sum + row.count, 0)} />
        </section>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Monthly seeker signups</h2><p className="text-xs text-[#78847F]">New seeker profiles by month.</p></div>
            <div className="space-y-2 p-3">{monthlySeekers.length === 0 ? <EmptyState title="No signup data" description="Monthly seeker signups appear once profiles exist." /> : monthlySeekers.map((row) => (<div key={row.month} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.month}</p><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Monthly searches</h2><p className="text-xs text-[#78847F]">Recorded search events by month.</p></div>
            <div className="space-y-2 p-3">{monthlySearches.length === 0 ? <EmptyState title="No search data" description="Search activity appears as renters use the platform." /> : monthlySearches.map((row) => (<div key={row.month} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.month}</p><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
          </Card>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Saved search cadence</h2><p className="text-xs text-[#78847F]">Frequency and alert settings.</p></div>
            <div className="space-y-2 p-3">{savedSearches.length === 0 ? <EmptyState title="No saved searches" description="Saved search cadence appears once renters save searches." /> : savedSearches.map((row, index) => (<div key={`${row.frequency}-${row.alertsEnabled}-${index}`} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex items-center gap-2"><p className="text-sm font-bold text-[#26332F]">{row.frequency}</p><Badge tone={row.alertsEnabled ? "teal" : "gray"}>{row.alertsEnabled ? "alerts on" : "alerts off"}</Badge></div><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Top alert zones</h2><p className="text-xs text-[#78847F]">Active area alerts by province and district code.</p></div>
            <div className="space-y-2 p-3">{alertZones.length === 0 ? <EmptyState title="No active area alerts" description="Area alert zones appear once renters subscribe." /> : alertZones.slice(0, 20).map((row, index) => (<div key={`${row.provinceCode}-${row.districtCode}-${index}`} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">Province {row.provinceCode} · District {row.districtCode}</p><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function RentersPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><RenterAcquisition /></Suspense>;
}
