import type { Metadata } from "next";
import { and, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { db } from "@/db";
import { listings, reports, unlocks } from "@/db/schema";

import { ManageActions } from "./manage-actions";

export const metadata: Metadata = {
  title: "Manage your listing",
  robots: { index: false, follow: false },
};

type Params = { token: string };

function formatDate(value: Date | null): string {
  if (!value) return "not set";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

async function ManageContent({ params }: { params: Promise<Params> }) {
  const { token } = await params;
  const listing = await db.query.listings.findFirst({
    where: eq(listings.manageToken, token),
    columns: {
      id: true,
      title: true,
      status: true,
      rentRwf: true,
      districtName: true,
      sectorName: true,
      villageName: true,
      expiresAt: true,
      viewCount: true,
      propertyVerifiedAt: true,
      identityVerifiedAt: true,
      moderationNote: true,
      lastVerifiedAt: true,
      createdAt: true,
    },
  });

  if (!listing) notFound();

  const [[contacts], [reportCount]] = await Promise.all([
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(unlocks)
      .where(
        and(
          eq(unlocks.listingId, listing.id),
          eq(unlocks.status, "completed"),
        ),
      ),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(reports)
      .where(eq(reports.listingId, listing.id)),
  ]);

  const rent = new Intl.NumberFormat("en-RW").format(listing.rentRwf);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Private landlord link
        </p>
        <h1 className="mt-1 text-xl font-bold text-ink ">
          {listing.title}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {listing.villageName}, {listing.sectorName}, {listing.districtName}
        </p>
        {listing.moderationNote && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800   ">
            Correction needed: {listing.moderationNote}
          </p>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-white p-4 text-sm sm:grid-cols-4  ">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
            Status
          </dt>
          <dd className="mt-0.5 font-semibold text-ink ">
            {listing.status}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
            Rent
          </dt>
          <dd className="mt-0.5 font-semibold text-ink ">
            {rent} RWF
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
            Live until
          </dt>
          <dd className="mt-0.5 font-semibold text-ink ">
            {formatDate(listing.expiresAt)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
            Last confirmed
          </dt>
          <dd className="mt-0.5 font-semibold text-ink ">
            {formatDate(listing.lastVerifiedAt ?? listing.createdAt)}
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-white p-3  ">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Public views
          </p>
          <p className="text-lg font-bold text-ink ">
            {listing.viewCount.toLocaleString("en-US")}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3  ">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Contacts unlocked
          </p>
          <p className="text-lg font-bold text-ink ">
            {contacts?.n ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3  ">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            View-to-contact
          </p>
          <p className="text-lg font-bold text-ink ">
            {listing.viewCount > 0
              ? `${(((contacts?.n ?? 0) / listing.viewCount) * 100).toFixed(1)}%`
              : "0.0%"}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3  ">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Seeker reports
          </p>
          <p className="text-lg font-bold text-ink ">
            {reportCount?.n ?? 0}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
        <span
          className={
            listing.propertyVerifiedAt
              ? "rounded-full bg-brand-50 px-2.5 py-1 text-brand-600  "
              : "rounded-full bg-surface-muted px-2.5 py-1 text-muted "
          }
        >
          Property {listing.propertyVerifiedAt ? "checked" : "not checked"}
        </span>
        <span
          className={
            listing.identityVerifiedAt
              ? "rounded-full bg-brand-50 px-2.5 py-1 text-brand-600  "
              : "rounded-full bg-surface-muted px-2.5 py-1 text-muted "
          }
        >
          Identity {listing.identityVerifiedAt ? "checked" : "not checked"}
        </span>
        <Link
          href={`/listings/${listing.id}`}
          className="rounded-full border border-border-strong px-2.5 py-1 text-secondary  "
        >
          View public page
        </Link>
      </div>

      <ManageActions token={token} />

      <p className="rounded-xl bg-surface-muted p-3 text-xs text-muted ">
        We ask every 14 days if the room is still vacant. If you do not confirm,
        the listing is hidden automatically so seekers only see real vacancies.
        Keep this link private - anyone with it can update the listing.
      </p>
    </div>
  );
}

export default function ManagePage({ params }: { params: Promise<Params> }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="h-40 animate-pulse rounded-2xl bg-surface-muted " />
          }
        >
          <ManageContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
