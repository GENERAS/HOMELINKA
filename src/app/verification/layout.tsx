import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { getStaffSession, roleLabel } from "@/lib/staff-auth";
import {
  canAccessVerification,
  verificationSummary,
} from "@/lib/verification";

import { VerificationShell } from "./verification-shell";

function AccessDenied() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-[#E5EAE7] bg-white p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Identity and property verification
        </p>
        <h1 className="mt-1 text-xl font-black text-[#26332F]">
          Verification access required
        </h1>
        <p className="mt-1 text-sm leading-6 text-[#78847F]">
          Your staff account does not include verification permissions. Ask an
          administrator to grant the verification officer role.
        </p>
        <Link
          href="/admin"
          className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
        >
          Open admin console
        </Link>
      </div>
    </main>
  );
}

async function ShellFrame({ children }: { children: ReactNode }) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/verification");
  if (!canAccessVerification(session)) return <AccessDenied />;

  const summary = await verificationSummary(session);

  return (
    <VerificationShell
      name={session.name}
      roleLabel={roleLabel(session.role)}
      department={session.department}
      queueCount={
        summary.submitted + summary.underReview + summary.infoRequested
      }
      assignedCount={summary.assignedToMe}
    >
      {children}
    </VerificationShell>
  );
}

export default function VerificationLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F8F7]" />}>
      <ShellFrame>{children}</ShellFrame>
    </Suspense>
  );
}
