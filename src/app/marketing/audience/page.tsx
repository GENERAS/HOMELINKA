import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadAudienceSegmentation } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Card, EmptyState, PageHeader, Stat } from "../ui";

function SegmentRows({ rows, emptyTitle }: { rows: { value: string | null; count: number }[]; emptyTitle: string }) {
  return rows.length === 0 ? <EmptyState title={emptyTitle} description="Segments appear once profile data exists." /> : (
    <div className="space-y-2">{rows.map((row, index) => (<div key={`${row.value ?? "unset"}-${index}`} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.value ?? "Not set"}</p><p className="text-sm font-black text-[#087E73]">{row.count}</p></div>))}</div>
  );
}

async function AudienceSegmentation() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/audience");
  const { seekerLanguage, seekerContact, userLanguage, userContact } = await loadAudienceSegmentation();
  const seekerTotal = seekerLanguage.reduce((sum, row) => sum + row.count, 0);
  return (
    <>
      <PageHeader eyebrow="Insights" title="Audience segmentation" description="Aggregated language and contact-channel breakdowns for seekers and platform users. No personal identifiers are shown." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Seeker profiles" value={seekerTotal} />
          <Stat label="Seeker languages" value={seekerLanguage.length} />
          <Stat label="User languages" value={userLanguage.length} />
        </section>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Seeker language</h2><p className="text-xs text-[#78847F]">Preferred language distribution.</p></div><div className="p-3"><SegmentRows rows={seekerLanguage} emptyTitle="No seeker language data" /></div></Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Seeker contact preference</h2><p className="text-xs text-[#78847F]">Phone or email preference.</p></div><div className="p-3"><SegmentRows rows={seekerContact} emptyTitle="No seeker contact data" /></div></Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">User language</h2><p className="text-xs text-[#78847F]">Platform user preferred language.</p></div><div className="p-3"><SegmentRows rows={userLanguage} emptyTitle="No user language data" /></div></Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">User contact preference</h2><p className="text-xs text-[#78847F]">Platform user contact channel.</p></div><div className="p-3"><SegmentRows rows={userContact} emptyTitle="No user contact data" /></div></Card>
        </div>
      </div>
    </>
  );
}

export default function AudiencePage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><AudienceSegmentation /></Suspense>;
}
