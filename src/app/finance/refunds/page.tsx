import { redirect } from "next/navigation";
import { Suspense } from "react";

import { financePermissions, formatDate, formatRelative, formatRwf, loadRefunds, refundStatusTone, scopeLabel } from "@/lib/finance";
import { getStaffSession } from "@/lib/staff-auth";

import { RefundDecisionActions } from "../finance-actions";
import { Badge, Card, EmptyState, FilterLink, PageHeader, inputClass } from "../ui";

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const STATUS_TABS = ["all", "pending", "approved", "refunded", "rejected"] as const;

async function Refunds({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/finance/refunds");
  const params = await searchParams;
  const status = firstValue(params.status) || "pending";
  const search = firstValue(params.search);
  const assigned = firstValue(params.assigned) === "me";
  const rows = await loadRefunds(session, { status, search, assignedToMe: assigned, limit: 120 });
  const perms = financePermissions(session);

  function tabHref(next: { status?: string; assigned?: boolean }) {
    const query = new URLSearchParams();
    const s = next.status ?? status;
    const a = next.assigned ?? assigned;
    if (s !== "all") query.set("status", s);
    if (search) query.set("search", search);
    if (a) query.set("assigned", "me");
    const suffix = query.toString();
    return suffix ? `/finance/refunds?${suffix}` : "/finance/refunds";
  }

  return (
    <>
      <PageHeader eyebrow="Refunds" title="Refund requests" description={`Review and decide refund requests in ${scopeLabel(session).toLowerCase()}. Every decision is audited.`} />
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => <FilterLink key={tab} href={tabHref({ status: tab })} active={status === tab}>{tab === "all" ? "All" : tab[0].toUpperCase() + tab.slice(1)}</FilterLink>)}
            <FilterLink href={tabHref({ assigned: !assigned })} active={assigned}>Assigned to me</FilterLink>
          </div>
          <form action="/finance/refunds" method="get" className="flex min-w-0 flex-1 justify-end gap-2">
            {status !== "all" && <input type="hidden" name="status" value={status} />}
            {assigned && <input type="hidden" name="assigned" value="me" />}
            <input type="search" name="search" defaultValue={search} placeholder="Search phone, listing, reason..." className={inputClass + " max-w-xs"} />
            <button type="submit" className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]">Search</button>
          </form>
        </div>

        <p className="text-xs text-[#78847F]">{rows.length} refund request{rows.length === 1 ? "" : "s"} shown</p>

        {rows.length === 0 ? <EmptyState title="No refund requests" description="No refund requests match this view." /> : (
          <div className="space-y-2">
            {rows.map((row) => (
              <Card key={row.id} className="p-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5"><Badge tone={refundStatusTone(row.status)}>{row.status}</Badge>{row.assignedName && <Badge tone="blue">Assigned: {row.assignedName}</Badge>}</div>
                    <p className="mt-1 text-sm font-bold text-[#26332F]">{row.requesterPhone} · {formatRwf(row.amountRwf)}</p>
                    <p className="text-xs text-[#78847F]">{row.listingTitle ?? "No listing"} · {formatDate(row.createdAt, true)} · {formatRelative(row.createdAt)}</p>
                    <p className="mt-1 text-sm leading-6 text-[#5C6964]">{row.reason}</p>
                    {row.decisionReason && <p className="mt-1 text-xs text-[#78847F]">Decision note: {row.decisionReason}</p>}
                    {row.reviewedAt && <p className="mt-0.5 text-xs text-[#9AA5A0]">Reviewed {formatDate(row.reviewedAt, true)}</p>}
                  </div>
                  <div className="w-full max-w-sm">
                    {row.status === "pending" ? <RefundDecisionActions refundId={row.id} canDecide={perms.canApproveRefunds} /> : <span className="text-xs text-[#78847F]">No action needed</span>}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function FinanceRefundsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Refunds searchParams={searchParams} /></Suspense>;
}
