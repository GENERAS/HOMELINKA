import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "You are offline",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 ">
          No connection
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink ">
          You are offline
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted">
          Saved rooms and previously opened pages may still be available on this
          device. Reconnect to load live listings and landlord contacts.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            href="/"
            className="rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Try home
          </Link>
          <Link
            href="/saved"
            className="rounded-xl border border-border-strong px-5 py-3 text-sm font-semibold text-secondary hover:bg-surface-muted   "
          >
            Saved rooms
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
