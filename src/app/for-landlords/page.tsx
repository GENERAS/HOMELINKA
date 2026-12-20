import type { Metadata } from "next";
import Link from "next/link";

import { PublicPage } from "@/components/public-page";
import { UNLOCK_PRICE_RWF } from "@/lib/constants";

export const metadata: Metadata = {
  title: "For landlords",
  description:
    "List a vacant room for free and receive direct enquiries from verified seekers.",
};

export default function ForLandlordsPage() {
  return (
    <PublicPage>
      <h1 className="text-2xl font-bold text-ink">For landlords</h1>
      <p className="mt-1 text-sm text-muted">
        Publish a vacant room, keep the details current and speak directly with
        the person who unlocks it.
      </p>
      <div className="mt-5 space-y-3 text-sm leading-relaxed text-secondary">
        <p className="rounded-xl border border-border bg-white p-4">
          Listing a room is free. Add approved photos, rent, deposit, advance,
          amenities, administrative location and private directions.
        </p>
        <p className="rounded-xl border border-border bg-white p-4">
          Your phone number and private directions stay hidden from public
          pages. Seekers pay {UNLOCK_PRICE_RWF} RWF only when they want to
          contact you about a specific room.
        </p>
        <p className="rounded-xl border border-border bg-white p-4">
          Keep availability current. Stale rooms are hidden until they are
          confirmed again, which protects seekers and serious landlords.
        </p>
        <p className="rounded-xl border border-border bg-white p-4">
          Manage an existing room with the private link sent when you submit
          it. Keep that link safe because it grants access to your listing.
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href="/list-property"
          className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600"
        >
          List a property free
        </Link>
        <Link
          href="/help"
          className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted"
        >
          Landlord help
        </Link>
      </div>
    </PublicPage>
  );
}
