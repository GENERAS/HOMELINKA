import type { Metadata } from "next";
import Link from "next/link";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Verification explained",
  description:
    "What phone, identity, ownership and property confirmation labels mean on HomeLinka.",
};

const checks = [
  {
    label: "Phone verified",
    body: "Possession of the landlord phone number was verified. It does not mean identity, ownership or property details were checked.",
  },
  {
    label: "Identity verified",
    body: "The person's identity was checked. It does not by itself prove ownership or authority to rent the property.",
  },
  {
    label: "Ownership verified",
    body: "Ownership or authority to rent the property was checked. This is separate from identity and phone verification.",
  },
  {
    label: "Property confirmed",
    body: "Availability, photos or details were recently checked. The date indicates when that check happened.",
  },
];

export default function VerificationExplainedPage() {
  return (
    <PublicPage>
      <h1 className="text-2xl font-bold text-ink">Verification explained</h1>
      <p className="mt-1 text-sm text-muted">
        Each label means one specific check. A room may show some labels and
        not others.
      </p>
      <div className="mt-5 space-y-2">
        {checks.map((check) => (
          <section
            key={check.label}
            className="rounded-xl border border-border bg-white p-4"
          >
            <h2 className="text-sm font-bold text-ink">{check.label}</h2>
            <p className="mt-1 text-sm leading-relaxed text-secondary">
              {check.body}
            </p>
          </section>
        ))}
      </div>
      <p className="mt-5 rounded-xl bg-surface-muted p-4 text-sm text-secondary">
        HomeLinka never uses one general verified badge to imply that every
        check is complete. Check the labels and dates shown on each listing.
      </p>
      <p className="mt-4 text-sm text-secondary">
        Need more guidance?{" "}
        <Link href="/safety" className="font-semibold text-brand-600 underline">
          Read the safety guide
        </Link>
        .
      </p>
    </PublicPage>
  );
}
