import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession, sessionCan } from "@/lib/staff-auth";
import { loadAssignments, scopeLabel } from "@/lib/verification";

import { VerificationCaseRowCard } from "../case-row";
import { BoxedNotice, PageHeader } from "../ui";

async function Assignments() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/verification/assignments");

  const rows = await loadAssignments(session, 60);
  const canReview = sessionCan(session, "verification.review");

  return (
    <>
      <PageHeader
        eyebrow="My work"
        title="My assignments"
        description={`Active cases assigned to you under ${scopeLabel(session).toLowerCase()}. Release a case if you cannot complete the review.`}
        actions={
          <Link
            href="/verification/queue"
            className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62]"
          >
            Claim more cases
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <BoxedNotice>
          {session.isBootstrap
            ? "Bootstrap mode has no staff ID. Cases you start reviewing stay in the shared unassigned pool, and release returns them to the new queue."
            : "Cases are assigned to you when you start review. Keep evidence checks and notes factual — every action is audited."}
        </BoxedNotice>

        <p className="text-[11px] text-[#78847F]">
          {rows.length} active case{rows.length === 1 ? "" : "s"}
        </p>

        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9E2DD] bg-white px-5 py-10 text-center">
            <p className="text-sm font-bold text-[#26332F]">No active assignments</p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#78847F]">
              Claim a case from the verification queue to start a review.
            </p>
            <Link
              href="/verification/queue"
              className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
            >
              Open case queue
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((row) => (
              <VerificationCaseRowCard
                key={row.id}
                row={row}
                staffId={session.staffId}
                isBootstrap={session.isBootstrap}
                canReview={canReview}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function VerificationAssignmentsPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <Assignments />
    </Suspense>
  );
}
