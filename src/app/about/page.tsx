import type { Metadata } from "next";
import Link from "next/link";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "About HomeLinka",
  description:
    "HomeLinka is a Rwanda-focused rental discovery site connecting seekers with landlords directly.",
};

export default function AboutPage() {
  return (
    <PublicPage>
      <h1 className="text-2xl font-bold text-ink">About HomeLinka</h1>
      <p className="mt-1 text-sm text-muted">
        Rental discovery built around clear information and direct contact.
      </p>
      <div className="mt-5 space-y-3 text-sm leading-relaxed text-secondary">
        <p className="rounded-xl border border-border bg-white p-4">
          HomeLinka helps house seekers find rooms across Rwanda using real
          locations, approved property photos and available listings only.
        </p>
        <p className="rounded-xl border border-border bg-white p-4">
          Browsing and saved comparisons are free. Private landlord contact
          details require a completed 500 RWF unlock so that only interested
          seekers reach the landlord.
        </p>
        <p className="rounded-xl border border-border bg-white p-4">
          Verification labels are kept separate. A phone check, identity check,
          ownership check and recent availability confirmation mean different
          things and are never merged into a single claim.
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href="/how-it-works"
          className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600"
        >
          How it works
        </Link>
        <Link
          href="/safety/verification"
          className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted"
        >
          Verification explained
        </Link>
      </div>
    </PublicPage>
  );
}
