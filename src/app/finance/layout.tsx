import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { canAccessFinance, financeSummary } from "@/lib/finance";
import { getStaffSession, roleLabel } from "@/lib/staff-auth";

import { FinanceShell } from "./finance-shell";

function AccessDenied() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-[#E5EAE7] bg-white p-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">Finance and payments</p>
        <h1 className="mt-1 text-xl font-black text-[#26332F]">Finance access required</h1>
        <p className="mt-1 text-sm leading-6 text-[#78847F]">Your staff account does not include finance permissions. Ask an administrator to grant the finance officer role.</p>
        <Link href="/admin" className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]">Open admin console</Link>
      </div>
    </main>
  );
}

async function ShellFrame({ children }: { children: ReactNode }) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/finance");
  if (!canAccessFinance(session)) return <AccessDenied />;
  const summary = await financeSummary(session);
  return (
    <FinanceShell name={session.name} roleLabel={roleLabel(session.role)} department={session.department} txCount={summary.failedPayments + summary.pendingPayments} refundCount={summary.pendingRefunds}>
      {children}
    </FinanceShell>
  );
}

export default function FinanceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F8F7]" />}>
      <ShellFrame>{children}</ShellFrame>
    </Suspense>
  );
}
