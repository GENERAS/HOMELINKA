import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { financeSummary, formatDate, formatRelative, formatRwf, loadFinanceHistory, loadPayments, loadRefunds, paymentStatusTone, refundStatusTone, scopeLabel, financeActionLabel } from "@/lib/finance";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

async function Overview() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/finance");

  const [summary, payments, refunds, history] = await Promise.all([
    financeSummary(session),
    loadPayments(session, { limit: 6 }),
    loadRefunds(session, { status: "pending", limit: 6 }),
    loadFinanceHistory(session, 6),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Finance command"
        title={`Good to see you, ${session.name.split(" ")[0]}`}
        description={`${scopeLabel(session)} - Reconcile unlock payments, review refunds, and keep billing records clean.`}
        actions={<>
          <Link href="/finance/transactions" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Transactions</Link>
          <Link href="/finance/refunds" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Review refunds</Link>
        </>}
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Pending refunds" value={summary.pendingRefunds} href="/finance/refunds?status=pending" />
          <Stat label="Failed payments" value={summary.failedPayments} href="/finance/transactions?status=failed" />
          <Stat label="Pending payments" value={summary.pendingPayments} href="/finance/transactions?status=pending" />
          <Stat label="Completed today" value={summary.completedToday} href="/finance/transactions?status=completed" />
          <Stat label="Revenue today" value={formatRwf(summary.revenueToday)} />
          <Stat label="Assigned refunds" value={summary.assignedToMe} href="/finance/refunds?assigned=me" />
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div><h2 className="text-sm font-black text-[#26332F]">Recent payments</h2><p className="text-xs text-[#78847F]">Latest unlock payments in your scope.</p></div>
                <Link href="/finance/transactions" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link>
              </div>
              <div className="space-y-2 p-3">
                {payments.length === 0 ? <EmptyState title="No payments yet" description="Unlock payments will appear here." /> : payments.map((row) => (
                  <div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3">
                    <div className="flex flex-wrap items-center gap-1.5"><Badge tone={paymentStatusTone(row.status)}>{row.status}</Badge><Badge>{row.paymentMethod}</Badge></div>
                    <p className="mt-1 text-sm font-bold text-[#26332F]">{row.listingTitle}</p>
                    <p className="truncate text-xs text-[#78847F]">{row.seekerPhone} · {formatRwf(row.amountRwf)} · {formatRelative(row.createdAt)}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F4F2] px-4 py-3">
                <div><h2 className="text-sm font-black text-[#26332F]">Pending refunds</h2><p className="text-xs text-[#78847F]">Oldest refund requests needing a decision.</p></div>
                <Link href="/finance/refunds" className="text-xs font-bold text-[#087E73] hover:underline">View all</Link>
              </div>
              <div className="space-y-2 p-3">
                {refunds.length === 0 ? <EmptyState title="No pending refunds" description="Refund requests will appear here when renters ask for a review." /> : refunds.map((row) => (
                  <Link key={row.id} href="/finance/refunds" className="block rounded-xl border border-[#E5EAE7] bg-white p-3 hover:border-[#087E73]">
                    <div className="flex flex-wrap items-center gap-1.5"><Badge tone={refundStatusTone(row.status)}>{row.status}</Badge>{row.assignedName && <Badge tone="blue">Assigned {row.assignedName}</Badge>}</div>
                    <p className="mt-1 text-sm font-bold text-[#26332F]">{row.requesterPhone} · {formatRwf(row.amountRwf)}</p>
                    <p className="line-clamp-1 text-xs text-[#78847F]">{row.reason}</p>
                  </Link>
                ))}
              </div>
            </Card>
          </div>

          <Card className="p-0">
            <div className="border-b border-[#F1F4F2] px-4 py-3">
              <h2 className="text-sm font-black text-[#26332F]">Recent finance activity</h2>
              <p className="text-xs text-[#78847F]">Audit trail for payments and refunds.</p>
            </div>
            <div className="space-y-3 p-4">
              {history.length === 0 ? <p className="text-xs text-[#78847F]">No finance actions yet.</p> : history.map((entry) => (
                <div key={entry.id} className="border-b border-[#F1F4F2] pb-3 last:border-0 last:pb-0">
                  <p className="text-xs font-bold text-[#26332F]">{financeActionLabel(entry.action)}</p>
                  <p className="mt-0.5 text-xs text-[#78847F]">{entry.actorRole ?? "staff"} · {formatDate(entry.createdAt)} · {formatRelative(entry.createdAt)}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function FinancePage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Overview /></Suspense>;
}
