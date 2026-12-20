import { and, count, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { db } from "@/db";
import { notifications, seekers } from "@/db/schema";
import { renterFirstName } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

import { RenterShell } from "./renter-shell";

function SignedOut() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#F7F8F7] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Renter dashboard
        </p>
        <h1 className="mt-2 text-2xl font-black text-[#26332F]">
          Sign in to your renter account
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#78847F]">
          Your saved homes, contact unlocks, viewing notes and alerts are tied to
          your phone number.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Link
            href="/restore"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62]"
          >
            Continue with phone
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#E5EAE7] px-4 text-sm font-semibold text-[#26332F] hover:border-[#087E73]"
          >
            Browse homes first
          </Link>
        </div>
      </div>
    </main>
  );
}

async function ShellFrame({ children }: { children: ReactNode }) {
  const phone = await getSeekerPhone();
  if (!phone) return <SignedOut />;

  const [seeker, unreadRow] = await Promise.all([
    db.query.seekers.findFirst({
      where: eq(seekers.phoneNumber, phone),
      columns: { fullName: true },
    }),
    db
      .select({ n: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.phoneNumber, phone),
          isNull(notifications.readAt),
        ),
      ),
  ]);

  const name = seeker?.fullName
    ? renterFirstName(seeker.fullName, phone)
    : "Renter";

  return (
    <RenterShell
      name={name}
      phone={phone}
      unread={Number(unreadRow[0]?.n ?? 0)}
    >
      {children}
    </RenterShell>
  );
}

export default function RenterLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F8F7]" />}>
      <ShellFrame>{children}</ShellFrame>
    </Suspense>
  );
}
