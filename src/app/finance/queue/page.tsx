import Link from "next/link";

export default function FinanceQueuePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-[#E5EAE7] bg-white p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">Finance</p>
        <h1 className="mt-1 text-xl font-black text-[#26332F]">Queue</h1>
        <p className="mt-2 text-sm leading-6 text-[#78847F]">Use Transactions for payment reconciliation and Refunds for refund decisions.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/finance/transactions?status=pending" className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]">Pending payments</Link>
          <Link href="/finance/refunds?status=pending" className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]">Pending refunds</Link>
        </div>
      </div>
    </main>
  );
}
