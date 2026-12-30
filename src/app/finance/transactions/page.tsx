import { redirect } from "next/navigation";
import { Suspense } from "react";

import { financePermissions, formatDate, formatRelative, formatRwf, loadPayments, paymentStatusTone, scopeLabel } from "@/lib/finance";
import { getStaffSession } from "@/lib/staff-auth";

import { ReconcilePaymentButton } from "../finance-actions";
import { Badge, Card, EmptyState, FilterLink, PageHeader, inputClass } from "../ui";

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const STATUS_TABS = ["all", "pending", "completed", "failed"] as const;

async function Transactions({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/finance/transactions");
  const params = await searchParams;
  const status = firstValue(params.status) || "all";
  const search = firstValue(params.search);
  const rows = await loadPayments(session, { status, search, limit: 120 });
  const perms = financePermissions(session);

  function tabHref(value: string) {
    const query = new URLSearchParams();
    if (value !== "all") query.set("status", value);
    if (search) query.set("search", search);
    const suffix = query.toString();
    return suffix ? `/finance/transactions?${suffix}` : "/finance/transactions";
  }

  return (
    <>
      <PageHeader eyebrow="Payments" title="Transactions" description={`Unlock payments in ${scopeLabel(session).toLowerCase()}. Reconcile only when provider evidence is clear.`} />
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">{STATUS_TABS.map((tab) => <FilterLink key={tab} href={tabHref(tab)} active={status === tab}>{tab === "all" ? "All" : tab[0].toUpperCase() + tab.slice(1)}</FilterLink>)}</div>
          <form action="/finance/transactions" method="get" className="flex min-w-0 flex-1 justify-end gap-2">
            {status !== "all" && <input type="hidden" name="status" value={status} />}
            <input type="search" name="search" defaultValue={search} placeholder="Search phone, listing, reference..." className={inputClass + " max-w-xs"} />
            <button type="submit" className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]">Search</button>
          </form>
        </div>
        <p className="text-xs text-[#78847F]">{rows.length} payment{rows.length === 1 ? "" : "s"} shown</p>
        {rows.length === 0 ? <EmptyState title="No payments found" description="Try a different status or search." /> : (
          <div className="space-y-2">
            {rows.map((row) => (
              <Card key={row.id} className="p-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5"><Badge tone={paymentStatusTone(row.status)}>{row.status}</Badge><Badge>{row.paymentMethod}</Badge>{row.providerStatus && <Badge tone="blue">Provider: {row.providerStatus}</Badge>}</div>
                    <p className="mt-1 text-sm font-bold text-[#26332F]">{row.listingTitle}</p>
                    <p className="text-xs text-[#78847F]">{row.seekerPhone} · {formatRwf(row.amountRwf)} · {formatDate(row.createdAt, true)}</p>
                    <p className="mt-1 text-xs text-[#9AA5A0]">Ref: {row.gatewayReference ?? "-"} {row.paidAt ? `· Paid ${formatRelative(row.paidAt)}` : ""}</p>
                    {row.failureReason && <p className="mt-1 text-xs text-[#B83824]">{row.failureReason}</p>}
                  </div>
                  {perms.canReconcile && row.status !== "completed" && (
                    <div className="flex flex-wrap gap-2">
                      <ReconcilePaymentButton unlockId={row.id} status="completed" />
                      {row.status !== "failed" && <ReconcilePaymentButton unlockId={row.id} status="failed" />}
                      {row.status !== "pending" && <ReconcilePaymentButton unlockId={row.id} status="pending" />}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function FinanceTransactionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Transactions searchParams={searchParams} /></Suspense>;
}
