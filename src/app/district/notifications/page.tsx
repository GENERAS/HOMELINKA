import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadDistrictAlerts } from "@/lib/district-admin";
import { getStaffSession } from "@/lib/staff-auth";
import Link from "next/link";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Notifications() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/district/notifications");
  const rows = await loadDistrictAlerts(session, 60);
  return (
    <>
      <PageHeader eyebrow="District notifications" title="Alerts" description="Complaints, escalations, verification, and location issues needing attention." />
      <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Attention list</h2><p className="text-xs text-[#78847F]">Newest first, scoped to your assigned area.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="All clear" description="No district alerts require attention right now." /> : rows.map((row) => (<Link key={row.key} href={row.href} className="block rounded-xl border border-[#E5EAE7] bg-white p-3 hover:border-[#087E73]"><div className="flex flex-wrap gap-1.5"><Badge tone={row.tone}>{row.tone === "coral" ? "urgent" : "attention"}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="mt-0.5 text-xs text-[#78847F]">{row.detail} · {formatRelative(row.createdAt)}</p></Link>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function DistrictNotificationsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Notifications /></Suspense>;
}
