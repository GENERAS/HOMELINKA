import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession, roleLabel, sessionCan } from "@/lib/staff-auth";
import {
  scopeLabel,
  verificationPermissions,
} from "@/lib/verification";

import { Badge, Card, PageHeader } from "../ui";

async function Profile() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/verification/profile");

  const permissions = verificationPermissions(session);
  const permissionRows = [
    ["View verification cases", permissions.canView],
    ["Review and claim evidence", permissions.canReview],
    ["Approve verification", permissions.canApprove],
    ["Request information or reject", permissions.canReject],
    ["View properties", sessionCan(session, "properties.view")],
    ["View analytics", sessionCan(session, "analytics.view")],
  ] as const;

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Profile and access"
        description="Your staff role, geographic scope, and verification permissions."
      />

      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[#E8F5F2] text-lg font-black text-[#05584F]">
                {(session.name.trim()[0] ?? "V").toUpperCase()}
              </span>
              <div>
                <h2 className="text-lg font-black text-[#26332F]">{session.name}</h2>
                <p className="text-xs text-[#78847F]">
                  {roleLabel(session.role)}
                  {session.department ? ` · ${session.department}` : ""}
                </p>
              </div>
            </div>
            <Badge tone={session.isBootstrap ? "amber" : "teal"}>
              {session.isBootstrap ? "Bootstrap session" : "Staff member"}
            </Badge>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                Email
              </dt>
              <dd className="mt-0.5 text-xs font-semibold text-[#26332F]">
                {session.email ?? "Not set"}
              </dd>
            </div>
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                Geographic scope
              </dt>
              <dd className="mt-0.5 text-xs font-semibold text-[#26332F]">
                {scopeLabel(session)}
              </dd>
            </div>
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                MFA
              </dt>
              <dd className="mt-0.5 text-xs font-semibold text-[#26332F]">
                {session.mfaEnabled
                  ? "Enabled"
                  : session.mfaRequired
                    ? "Required — not enabled"
                    : "Not enabled"}
              </dd>
            </div>
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                Staff ID
              </dt>
              <dd className="mt-0.5 truncate text-xs font-semibold text-[#26332F]">
                {session.staffId ?? "Bootstrap / no staff row"}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Permissions</h2>
          <ul className="mt-2 divide-y divide-[#F1F4F2]">
            {permissionRows.map(([label, allowed]) => (
              <li
                key={label}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <span className="text-[#5C6964]">{label}</span>
                <Badge tone={allowed ? "teal" : "gray"}>
                  {allowed ? "Allowed" : "Denied"}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Need a change?</h2>
          <p className="mt-1.5 text-[11px] leading-5 text-[#5C6964]">
            Ask a superadmin or national administrator to update your role or
            geographic scope. Verification officers should only review cases
            inside their assigned province or district.
          </p>
          <Link
            href="/verification/guidelines"
            className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Read verification guidelines
          </Link>
        </Card>
      </div>
    </>
  );
}

export default function VerificationProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <Profile />
    </Suspense>
  );
}
