import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession, sessionCan } from "@/lib/staff-auth";
import {
  loadSupportTickets,
  normalizeSupportPriority,
  supportPriorityLabel,
} from "@/lib/support";

import { SupportTicketRowCard } from "../ticket-row";
import { EmptyState, FilterLink, PageHeader, inputClass } from "../ui";

const STATUS_TABS = [
  { value: "open_status", label: "All open" },
  { value: "open", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "waiting", label: "Waiting" },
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
  if (!session) redirect("/admin/login?next=/support/queue");

  const params = await searchParams;
  const status = firstValue(params.status) || "open_status";
  const search = firstValue(params.search);
  const priority = firstValue(params.priority) || "all";

  const rows = await loadSupportTickets(session, {
    status,
    search,
    priority,
    limit: 100,
  });
  const canAssign = sessionCan(session, "support.assign");

  function tabHref(value: string) {
    const query = new URLSearchParams();
    if (value !== "open_status") query.set("status", value);
    if (search) query.set("search", search);
    if (priority !== "all") query.set("priority", priority);
    const suffix = query.toString();
    return suffix ? `/support/queue?${suffix}` : "/support/queue";
  }

  return (
    <>
      <PageHeader
        eyebrow="Ticket queue"
        title="Support queue"
        description="Urgent and high-priority tickets surface first. Claim a ticket before replying so ownership is clear."
        actions={
          <Link
            href="/support/assignments"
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
          <form action="/support/queue" method="get" className="flex min-w-0 flex-1 justify-end gap-2">
            {status !== "open_status" && (
              <input type="hidden" name="status" value={status} />
            )}
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search ticket, requester, phone..."
              className={inputClass + " max-w-xs"}
            />
            <select
              name="priority"
              defaultValue={priority}
              className={inputClass + " max-w-36"}
              aria-label="Filter priority"
            >
              <option value="all">All priorities</option>
              {["low", "normal", "high", "urgent"].map((value) => (
                <option key={value} value={value}>
                  {supportPriorityLabel(value)}
                </option>
              ))}
            </select>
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
              ? "No tickets match this view."
              : `${rows.length} ticket${rows.length === 1 ? "" : "s"} shown`}
            {priority !== "all"
              ? ` · ${supportPriorityLabel(normalizeSupportPriority(priority))} priority`
              : ""}
          </p>
          {(search || priority !== "all") && (
            <Link href={tabHref(status)} className="font-bold text-[#087E73] hover:underline">
              Clear filters
            </Link>
          )}
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="Queue is clear"
            description={
              search || priority !== "all"
                ? "No tickets match these filters. Try a different search or priority."
                : "There are no open tickets in this view. Check ticket history or come back later."
            }
            actionHref="/support/history"
            actionLabel="View ticket history"
          />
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

export default function SupportQueuePage({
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
