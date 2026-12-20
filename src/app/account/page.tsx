import { and, desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AccountDeviceData } from "@/components/account-device-data";
import { SeekerSignOut } from "@/components/seeker-sign-out";
import { SiteHeader } from "@/components/site-header";
import { db } from "@/db";
import {
  areaAlerts,
  districts,
  seekers,
  sectors,
  unlocks,
  villages,
} from "@/db/schema";
import { getSeekerPhone } from "@/lib/seeker-session";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

async function AccountContent() {
  const phone = await getSeekerPhone();

  if (!phone) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 xl:px-8">
          <h1 className="text-xl font-bold text-ink ">
            My account
          </h1>
          <p className="mt-2 text-sm text-muted">
            Sign in with the phone number you use to unlock rooms. No password
            needed.
          </p>
          <Link
            href="/restore"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Sign in with phone
          </Link>
        </main>
      </>
    );
  }

  const [seeker, [unlockCount], [alertCount], alerts] = await Promise.all([
    db.query.seekers.findFirst({
      where: eq(seekers.phoneNumber, phone),
      columns: { freeUnlockCredits: true, isBlocked: true },
    }),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(unlocks)
      .where(
        and(eq(unlocks.seekerPhone, phone), eq(unlocks.status, "completed")),
      ),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(areaAlerts)
      .where(
        and(
          eq(areaAlerts.phoneNumber, phone),
          eq(areaAlerts.isActive, true),
        ),
      ),
    db
      .select({
        id: areaAlerts.id,
        districtName: districts.name,
        sectorName: sectors.name,
        villageName: villages.name,
      })
      .from(areaAlerts)
      .leftJoin(districts, eq(areaAlerts.districtCode, districts.code))
      .leftJoin(sectors, eq(areaAlerts.sectorCode, sectors.code))
      .leftJoin(villages, eq(areaAlerts.villageCode, villages.code))
      .where(
        and(
          eq(areaAlerts.phoneNumber, phone),
          eq(areaAlerts.isActive, true),
        ),
      )
      .orderBy(desc(areaAlerts.createdAt))
      .limit(10),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 xl:px-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 ">
              Renter workspace
            </p>
            <h1 className="text-xl font-bold text-ink ">
              My account
            </h1>
            <p className="mt-1 text-sm text-muted">{phone}</p>
          </div>
          <SeekerSignOut />
        </div>

        {seeker?.isBlocked && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700  ">
            This account is restricted. Contact support if you think this is a
            mistake.
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link
            href="/unlocks"
            className="rounded-xl border border-border bg-white p-3 hover:border-brand-400  "
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Unlocked contacts
            </p>
            <p className="mt-1 text-2xl font-bold text-ink ">
              {unlockCount?.n ?? 0}
            </p>
          </Link>
          <div className="rounded-xl border border-border bg-white p-3  ">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Free unlock credits
            </p>
            <p className="mt-1 text-2xl font-bold text-ink ">
              {seeker?.freeUnlockCredits ?? 0}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <AccountDeviceData />
        </div>

        <section className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
              Area alerts ({alertCount?.n ?? 0})
            </h2>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-600 underline "
            >
              Add from search
            </Link>
          </div>
          {alerts.length === 0 ? (
            <p className="mt-2 rounded-xl border border-dashed border-border-strong p-5 text-center text-sm text-muted ">
              Search for an area and tap the alert button to hear about new rooms.
            </p>
          ) : (
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {alerts.map((alert) => (
                <li
                  key={alert.id}
                  className="rounded-xl border border-border bg-white p-3 text-sm  "
                >
                  {[alert.villageName, alert.sectorName, alert.districtName]
                    .filter(Boolean)
                    .join(", ") || "Saved area"}
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          <Link
            href="/renter"
            className="rounded-xl bg-brand-500 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-brand-600"
          >
            Open dashboard
          </Link>
          <Link
            href="/saved"
            className="rounded-xl border border-border-strong px-4 py-3 text-center text-sm font-semibold text-secondary hover:bg-surface-muted   "
          >
            Saved & recent
          </Link>
          <Link
            href="/list-property"
            className="rounded-xl border border-border-strong px-4 py-3 text-center text-sm font-semibold text-secondary hover:bg-surface-muted   "
          >
            List a property
          </Link>
        </div>
      </main>
    </>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 xl:px-8">
          <div className="h-40 animate-pulse rounded-2xl bg-surface-muted " />
        </main>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
