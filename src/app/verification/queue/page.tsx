import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession, sessionCan } from "@/lib/staff-auth";
import { loadVerificationQueue } from "@/lib/verification";

import { VerificationCaseRowCard } from "../case-row";
import {
  EmptyState,
  FilterLink,
  PageHeader,
  inputClass,
} from "../ui";

const STATUS_TABS = [
  { value: "all", label: "All open" },
  { value: "submitted", label: "New" },
  { value: "under_review", label: "In review" },
  { value: "info_requested", label: "Needs info" },
] as const;

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

async function Queue({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/verification/queue");

  const params = await searchParams;
  const status = firstValue(params.status) || "all";
  const search = firstValue(params.search);

  const rows = await loadVerificationQueue(session, { status, search, limit: 80 });
  const canReview = sessionCan(session, "verification.review");

  function tabHref(value: string) {
    const query = new URLSearchParams();
    if (value !== "all") query.set("status", value);
    if (search) query.set("search", search);
    const suffix = query.toString();
    return suffix ? `/verification/queue?${suffix}` : "/verification/queue";
  }

  return (
    <>
      <PageHeader
        eyebrow="Case queue"
        title="Verification queue"
        description="Oldest submissions first. Claim a case before reviewing evidence so your teammates can see who is working it."
        actions={
          <Link
            href="/verification/assignments"
            className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
          >
            My assignments
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <FilterLink
                key={tab.value}
                href={tabHref(tab.value)}
                active={status === tab.value}
              >
                {tab.label}
              </FilterLink>
            ))}
          </div>
          <form action="/verification/queue" method="get" className="flex min-w-0 flex-1 justify-end gap-2">
            {status !== "all" && <input type="hidden" name="status" value={status} />}
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search case, landlord, phone..."
              className={inputClass + " max-w-xs"}
            />
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
            >
              Search
            </button>
          </form>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#78847F]">
          <p>
            {rows.length === 0
              ? "No cases match this view."
              : `${rows.length} case${rows.length === 1 ? "" : "s"} shown`}
          </p>
          {search && (
            <Link href={tabHref(status)} className="font-bold text-[#087E73] hover:underline">
              Clear search
            </Link>
          )}
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="Queue is clear"
            description={
              search
                ? "No cases match this search. Try a different name, phone, or case reference."
                : "There are no open verification cases in this view. Check decision history or come back later."
            }
            actionHref="/verification/history"
            actionLabel="View decision history"
          />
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

export default function VerificationQueuePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <Queue searchParams={searchParams} />
    </Suspense>
  );
}
