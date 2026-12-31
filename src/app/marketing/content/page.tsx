import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatDate, loadPromotionalContent, statusTone } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function PromotionalContent() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/content");
  const { content, templates } = await loadPromotionalContent();
  return (
    <>
      <PageHeader eyebrow="Content" title="Promotional content" description="Read-only view of announcements and notification templates used for growth messaging." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Announcements</h2><p className="text-xs text-[#78847F]">{content.length} messages.</p></div>
            <div className="space-y-2 p-3">{content.length === 0 ? <EmptyState title="No announcements" description="Announcements appear here once staff publish messages." /> : content.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge tone="blue">{row.channel}</Badge><Badge>{row.audience}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="text-xs text-[#78847F]">Scheduled {formatDate(row.scheduledAt)} · Sent {formatDate(row.sentAt)}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Notification templates</h2><p className="text-xs text-[#78847F]">{templates.length} templates.</p></div>
            <div className="space-y-2 p-3">{templates.length === 0 ? <EmptyState title="No templates" description="Notification templates appear here when configured." /> : templates.map((row) => (<div key={row.key} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={row.isActive ? "teal" : "gray"}>{row.isActive ? "active" : "inactive"}</Badge><Badge tone="blue">{row.channel}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.name}</p><p className="text-xs text-[#78847F]">{row.key} · Updated {formatDate(row.updatedAt)}</p></div>))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function ContentPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><PromotionalContent /></Suspense>;
}
