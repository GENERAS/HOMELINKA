import Link from "next/link";

export default function FinanceAssignmentsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-[#E5EAE7] bg-white p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">Finance</p>
        <h1 className="mt-1 text-xl font-black text-[#26332F]">Assignments</h1>
        <p className="mt-2 text-sm leading-6 text-[#78847F]">Refund assignment is handled from the refunds queue. Use the assigned-to-me filter to focus on your items.</p>
        <Link href="/finance/refunds?assigned=me" className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]">Open my refunds</Link>
      </div>
    </main>
  );
}
