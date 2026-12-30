import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadDistrictEscalations, statusTone } from "@/lib/district-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Escalations() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/district/escalations");
  const { tickets, incidents } = await loadDistrictEscalations(session, 60);
  return (
    <>
      <PageHeader eyebrow="District escalation" title="Escalations" description="High-priority or SLA-overdue tickets and open platform incidents." />
      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Priority support tickets</h2><p className="text-xs text-[#78847F]">High priority or past SLA in your area.</p></div>
          <div className="space-y-2 p-3">{tickets.length === 0 ? <EmptyState title="No escalated tickets" description="High-priority or overdue support tickets appear here." /> : tickets.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.priority)}>{row.priority}</Badge><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge tone="blue">{row.ticketNumber}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.subject}</p><p className="mt-0.5 text-xs text-[#78847F]">SLA: {row.slaDueAt ? formatRelative(row.slaDueAt) : "not set"} · Opened {formatRelative(row.createdAt)}</p></div>))}</div>
        </Card>
        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Open platform incidents</h2><p className="text-xs text-[#78847F]">Active incidents that may affect local operations.</p></div>
          <div className="space-y-2 p-3">{incidents.length === 0 ? <EmptyState title="No open incidents" description="Active platform incidents appear here." /> : incidents.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.severity)}>{row.severity}</Badge><Badge tone={statusTone(row.status)}>{row.status}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="mt-0.5 text-xs text-[#78847F]">{row.affectedArea} · {formatRelative(row.createdAt)}</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function DistrictEscalationsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Escalations /></Suspense>;
}
