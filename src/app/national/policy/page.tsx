import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatDate, loadPolicyMonitoring } from "@/lib/national-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Policy() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/national/policy");
  const { settings, flags, announcements, acceptances } = await loadPolicyMonitoring();
  return (
    <>
      <PageHeader eyebrow="Policy implementation" title="Policy monitoring" description="Platform settings, feature rollouts, announcements, and terms acceptance." />
      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Platform settings</h2><p className="text-xs text-[#78847F]">Latest configuration values.</p></div>
          <div className="space-y-2 p-3">{settings.length === 0 ? <EmptyState title="No settings" description="Platform settings appear here." /> : settings.map((row) => (<div key={row.key} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold text-[#26332F]">{row.key}</p><Badge tone="blue">{row.category}</Badge></div><p className="truncate text-xs text-[#78847F]">{row.value} · Updated {formatDate(row.updatedAt, true)}</p></div>))}</div>
        </Card>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Feature flags</h2><p className="text-xs text-[#78847F]">Rollout status across the platform.</p></div>
          <div className="space-y-2 p-3">{flags.length === 0 ? <EmptyState title="No feature flags" description="Feature flags appear here." /> : flags.map((row) => (<div key={row.key} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold text-[#26332F]">{row.name}</p><p className="text-xs text-[#78847F]">{row.key} · {row.rolloutPct}% rollout</p></div><Badge tone={row.enabled ? "teal" : "gray"}>{row.enabled ? "enabled" : "disabled"}</Badge></div></div>))}</div>
        </Card>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Announcements</h2><p className="text-xs text-[#78847F]">Recent broadcasts and drafts.</p></div>
            <div className="space-y-2 p-3">{announcements.length === 0 ? <EmptyState title="No announcements" description="Announcements appear here." /> : announcements.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge>{row.status}</Badge><Badge tone="blue">{row.audience}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="text-xs text-[#78847F]">{formatDate(row.sentAt ?? row.createdAt, true)}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Terms acceptance</h2><p className="text-xs text-[#78847F]">Recorded acceptances by document version.</p></div>
            <div className="space-y-2 p-3">{acceptances.length === 0 ? <EmptyState title="No acceptances" description="Terms acceptance counts appear here." /> : acceptances.map((row) => (<div key={`${row.documentType}:${row.documentVersion}`} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.documentType} v{row.documentVersion}</p><p className="text-xs text-[#78847F]">{row.count} acceptances</p></div>))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function NationalPolicyPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Policy /></Suspense>;
}
