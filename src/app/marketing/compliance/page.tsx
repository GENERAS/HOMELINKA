import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loadConsentCompliance } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "../ui";

async function ConsentCompliance() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/compliance");
  const { terms, announcementsByChannel, templates, labelled } = await loadConsentCompliance();
  const unlabelled = labelled.find((row) => row.labelled === false)?.count ?? 0;
  return (
    <>
      <PageHeader eyebrow="Governance" title="Consent and communication compliance" description="Terms acceptance, channel targeting, active templates, and promotion disclosure signals." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Stat label="Terms records" value={terms.reduce((sum, row) => sum + row.count, 0)} />
          <Stat label="Announcement groups" value={announcementsByChannel.length} />
          <Stat label="Template channels" value={templates.length} />
          <Stat label="Unlabelled campaigns" value={unlabelled} hint="Should be zero" />
        </section>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Terms acceptances</h2><p className="text-xs text-[#78847F]">By document type and version.</p></div>
            <div className="space-y-2 p-3">{terms.length === 0 ? <EmptyState title="No acceptances yet" description="Terms acceptances appear once users accept documents." /> : terms.map((row, index) => (<div key={`${row.documentType}-${row.documentVersion}-${index}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone="teal">{row.documentType}</Badge><Badge>v{row.documentVersion}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.count} acceptances</p><p className="text-xs text-[#78847F]">Latest {row.latestAt ? new Date(row.latestAt).toLocaleDateString() : "Not set"}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Announcement targeting</h2><p className="text-xs text-[#78847F]">Audience, channel, and status groups.</p></div>
            <div className="space-y-2 p-3">{announcementsByChannel.length === 0 ? <EmptyState title="No announcements" description="Announcement targeting groups appear when messages are created." /> : announcementsByChannel.map((row, index) => (<div key={`${row.audience}-${row.channel}-${row.status}-${index}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge>{row.audience}</Badge><Badge tone="blue">{row.channel}</Badge><Badge tone="teal">{row.status}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.count} announcements</p></div>))}</div>
          </Card>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Template channels</h2><p className="text-xs text-[#78847F]">Active versus total templates.</p></div>
            <div className="space-y-2 p-3">{templates.length === 0 ? <EmptyState title="No templates" description="Template channel data appears once templates are configured." /> : templates.map((row) => (<div key={row.channel} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.channel}</p><p className="text-xs font-semibold text-[#78847F]">{row.active} active / {row.total} total</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Promotion disclosure</h2><p className="text-xs text-[#78847F]">Campaigns marked as labelled promotions.</p></div>
            <div className="space-y-2 p-3">{labelled.length === 0 ? <EmptyState title="No campaign disclosure data" description="Disclosure status appears once promotions exist." /> : labelled.map((row) => (<div key={String(row.labelled)} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><Badge tone={row.labelled ? "teal" : "coral"}>{row.labelled ? "labelled" : "unlabelled"}</Badge><p className="text-sm font-black text-[#26332F]">{row.count}</p></div>))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function CompliancePage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><ConsentCompliance /></Suspense>;
}
