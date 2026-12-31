import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadLandingPagePerformance } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Card, EmptyState, PageHeader, Stat } from "../ui";

async function LandingPagePerformance() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/landing-pages");
  const { byQuery, byType, byProvince, byDistrict } = await loadLandingPagePerformance();
  return (
    <>
      <PageHeader eyebrow="Insights" title="Landing-page performance" description="Search demand signals for public landing routes. Page-view analytics are not instrumented separately." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Stat label="Tracked queries" value={byQuery.length} />
          <Stat label="Property types" value={byType.length} />
          <Stat label="Provinces searched" value={byProvince.length} />
          <Stat label="Districts searched" value={byDistrict.length} />
        </section>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Top search terms</h2><p className="text-xs text-[#78847F]">Demand signals for SEO and landing copy.</p></div>
            <div className="space-y-2 p-3">{byQuery.length === 0 ? <EmptyState title="No search terms" description="Search terms appear once renters search." /> : byQuery.map((row) => (<div key={row.query ?? ""} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><div><p className="text-sm font-bold text-[#26332F]">{row.query}</p><p className="text-xs text-[#78847F]">Avg {row.avgResults} results</p></div><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Property-type demand</h2><p className="text-xs text-[#78847F]">Searches by property type.</p></div>
            <div className="space-y-2 p-3">{byType.length === 0 ? <EmptyState title="No property-type data" description="Property-type demand appears once renters filter or search." /> : byType.map((row) => (<div key={row.propertyType ?? ""} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><div><p className="text-sm font-bold text-[#26332F]">{row.propertyType}</p><p className="text-xs text-[#78847F]">Avg {row.avgResults} results</p></div><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
          </Card>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Province demand</h2><p className="text-xs text-[#78847F]">Searches by province code.</p></div>
            <div className="space-y-2 p-3">{byProvince.length === 0 ? <EmptyState title="No province demand" description="Province demand appears once renters search by location." /> : byProvince.map((row) => (<div key={row.provinceCode ?? ""} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">Province {row.provinceCode}</p><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">District demand</h2><p className="text-xs text-[#78847F]">Searches by province and district code.</p></div>
            <div className="space-y-2 p-3">{byDistrict.length === 0 ? <EmptyState title="No district demand" description="District demand appears once renters search by district." /> : byDistrict.slice(0, 20).map((row, index) => (<div key={`${row.provinceCode}-${row.districtCode}-${index}`} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">Province {row.provinceCode} · District {row.districtCode}</p><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function LandingPagesPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><LandingPagePerformance /></Suspense>;
}
