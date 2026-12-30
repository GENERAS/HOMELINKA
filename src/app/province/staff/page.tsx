import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatDate, formatRelative, loadDistrictAdmins } from "@/lib/province-admin";
import { getStaffSession, roleLabel } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Staff() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/province/staff");
  const rows = await loadDistrictAdmins(session, 50);
  return (
    <>
      <PageHeader eyebrow="Provincial oversight" title="District administrator oversight" description="District and province administrators operating within your assigned province." />
      <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Administrators in scope</h2><p className="text-xs text-[#78847F]">Role, status, and last sign-in.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No administrators in scope" description="Assigned district administrators appear here when authorized." /> : rows.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold text-[#26332F]">{row.name}</p><p className="text-xs text-[#78847F]">{roleLabel(row.role)} · {row.department ?? "No department"}</p></div><div className="flex flex-wrap gap-1.5"><Badge tone={row.isActive ? "teal" : "gray"}>{row.isActive ? "active" : "inactive"}</Badge>{row.adminLevel && <Badge tone="blue">{row.adminLevel}</Badge>}</div></div><p className="mt-1 text-xs text-[#78847F]">Last login: {formatDate(row.lastLoginAt, true)} ({formatRelative(row.lastLoginAt)})</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function ProvinceStaffPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Staff /></Suspense>;
}
