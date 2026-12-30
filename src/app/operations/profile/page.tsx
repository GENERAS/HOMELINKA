import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { operationsPermissions, operationsScopeLabel } from "@/lib/operations";
import { getStaffSession, roleLabel, sessionCan } from "@/lib/staff-auth";

import { Badge, Card, PageHeader } from "../ui";

async function Profile() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/operations/profile");
  const perms = operationsPermissions(session);
  const permissionRows = [
    ["View properties", perms.canViewProperties],
    ["View verification", perms.canViewVerification],
    ["View support", perms.canViewSupport],
    ["Assign support tickets", perms.canAssignSupport],
    ["View staff", perms.canViewStaff],
    ["Assign staff", perms.canAssignStaff],
    ["View analytics", perms.canViewAnalytics],
    ["View audit trail", perms.canViewAudit],
    ["Configure settings", perms.canViewSettings],
    ["View users", sessionCan(session, "users.view")],
  ] as const;

  return (
    <>
      <PageHeader eyebrow="Account" title="Profile and access" description="Your staff role, geographic scope, and operations permissions." />
      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[#E8F5F2] text-lg font-black text-[#05584F]">{(session.name.trim()[0] ?? "O").toUpperCase()}</span>
              <div><h2 className="text-lg font-black text-[#26332F]">{session.name}</h2><p className="text-xs text-[#78847F]">{roleLabel(session.role)}{session.department ? ` · ${session.department}` : ""}</p></div>
            </div>
            <Badge tone={session.isBootstrap ? "amber" : "teal"}>{session.isBootstrap ? "Bootstrap session" : "Staff member"}</Badge>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#F1F4F2] p-3"><dt className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">Email</dt><dd className="mt-0.5 text-xs font-semibold text-[#26332F]">{session.email ?? "Not set"}</dd></div>
            <div className="rounded-xl border border-[#F1F4F2] p-3"><dt className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">Geographic scope</dt><dd className="mt-0.5 text-xs font-semibold text-[#26332F]">{operationsScopeLabel(session)}</dd></div>
          </dl>
        </Card>
        <Card>
          <h3 className="text-sm font-black text-[#26332F]">Permissions</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {permissionRows.map(([label, enabled]) => (
              <div key={label} className="flex items-center justify-between rounded-lg border border-[#F1F4F2] px-3 py-2"><span className="text-xs text-[#5C6964]">{label}</span><Badge tone={enabled ? "teal" : "gray"}>{enabled ? "Allowed" : "No access"}</Badge></div>
            ))}
          </div>
          <p className="mt-3 text-xs text-[#78847F]">Need broader access? Ask an administrator. <Link href="/operations/guidelines" className="font-bold text-[#087E73] hover:underline">Read the operations playbook</Link>.</p>
        </Card>
      </div>
    </>
  );
}

export default function OperationsProfilePage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Profile /></Suspense>;
}
