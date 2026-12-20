import type { Metadata } from "next";
import Link from "next/link";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "How HomeLinka works",
  description:
    "Search available homes, verify your phone, unlock landlord contact details and manage your rental journey.",
};

const renterSteps = [
  { title: "Find a property", body: "Search by area, property type, budget and key features. Browsing is free." },
  { title: "Review details", body: "Check photos, rent, deposit, location and verification labels before you decide." },
  { title: "Unlock contact", body: "Verify your phone and pay 500 RWF to reveal the landlord phone and private directions for that property." },
];

const landlordSteps = [
  { title: "Create your account", body: "Verify your phone and set up a landlord workspace." },
  { title: "Add your property", body: "Provide accurate location, price, photos and permission to advertise." },
  { title: "Manage and respond", body: "Submit for review, keep availability current, and manage listings from your dashboard." },
];

export default function HowItWorksPage() {
  return (
    <PublicPage>
      <h1 className="text-2xl font-bold text-ink">How HomeLinka works</h1>
      <p className="mt-1 text-sm text-muted">Simple paths for renters and landlords.</p>

      <section className="mt-5">
        <h2 className="text-lg font-bold text-ink">For renters</h2>
        <ol className="mt-3 space-y-3">
          {renterSteps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-border bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">Step {index + 1}</p>
              <h3 className="mt-1 text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-secondary">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-bold text-ink">For landlords</h2>
        <ol className="mt-3 space-y-3">
          {landlordSteps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-border bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">Step {index + 1}</p>
              <h3 className="mt-1 text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-secondary">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-5 rounded-xl bg-surface-muted p-4 text-sm text-secondary">
        HomeLinka helps people discover and contact landlords directly. It does not guarantee a tenancy, property condition, or payment outcome outside the platform rules.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Find a home</Link>
        <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">List a property</Link>
      </div>
    </PublicPage>
  );
}
