import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession, sessionCan } from "@/lib/staff-auth";
import { loadSupportAssignments, scopeLabel } from "@/lib/support";

import { SupportTicketRowCard } from "../ticket-row";
import { BoxedNotice, PageHeader } from "../ui";

async function Assignments() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/support/assignments");

  const rows = await loadSupportAssignments(session, 60);
  const canAssign = sessionCan(session, "support.assign");

  return (
    <>
      <PageHeader
        eyebrow="My work"
        title="My assignments"
        description={`Active tickets assigned to you under ${scopeLabel(session).toLowerCase()}. Release a ticket if another agent should take it.`}
        actions={
          <Link
            href="/support/queue"
            className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62]"
          >
            Claim more tickets
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <BoxedNotice>
          {session.isBootstrap
            ? "Bootstrap mode has no staff ID. Tickets started in this session stay in the shared unassigned pool, and release returns them to the new queue."
            : "Tickets are assigned to you when you start review. Replies, internal notes, status changes, and priority changes are audited."}
        </BoxedNotice>

        <p className="text-[11px] text-[#78847F]">
          {rows.length} active ticket{rows.length === 1 ? "" : "s"}
        </p>

        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9E2DD] bg-white px-5 py-10 text-center">
            <p className="text-sm font-bold text-[#26332F]">No active assignments</p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#78847F]">
              Claim a ticket from the support queue to start working it.
            </p>
            <Link
              href="/support/queue"
              className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
            >
              Open ticket queue
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((row) => (
              <SupportTicketRowCard
                key={row.id}
                row={row}
                staffId={session.staffId}
                isBootstrap={session.isBootstrap}
                canAssign={canAssign}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function SupportAssignmentsPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <Assignments />
    </Suspense>
  );
}
