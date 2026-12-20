import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PublicPage } from "@/components/public-page";
import { listPricingProducts } from "@/lib/billing/service";

export const metadata: Metadata = {
  title: "Pricing",
  description: "HomeLinka pricing for renters, landlords, and property services.",
};

function money(v: number) { return `${v.toLocaleString("en-US")} RWF`; }

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true">
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

async function PricingContent() {
  const products = await listPricingProducts(true);
  const plans = products.filter((p) => p.category === "landlord_plan");
  const assisted = products.filter((p) => p.category === "assisted_service");
  const managed = products.filter((p) => p.category === "managed_service");
  const promos = products.filter((p) => p.category === "promotion");
  const unlocks = products.filter((p) => p.category === "renter_unlock");

  return (
    <PublicPage>
      <div className="mx-auto max-w-4xl text-center">
        <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-brand-700">
          HomeLinka pricing
        </span>
        <h1 className="mt-5 text-balance text-4xl font-black leading-tight tracking-tight text-ink sm:text-5xl">
          Choose how you manage your properties
        </h1>
        <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-secondary sm:text-lg">
          Start free. Get assistance when you need it. Let HomeLinka handle more when you are busy. Browsing is free for renters; you only pay when you choose a paid service or contact unlock.
        </p>
      </div>

      <section className="mt-12" aria-labelledby="landlord-plans-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="landlord-plans-heading" className="text-2xl font-black tracking-tight text-ink sm:text-3xl">Landlord plans</h2>
          <p className="text-sm text-muted">Clear pricing. No hidden broker fees.</p>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {plans.filter(p => p.key !== "plan_enterprise").map((p, index) => {
            const featured = index === 1;
            return (
              <div key={p.key} className={`group relative flex flex-col rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-card ${featured ? "border-brand-500 bg-gradient-to-b from-brand-50 to-white shadow-card" : "border-border bg-white"}`}>
                {featured ? <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white shadow-sm">Popular</span> : null}
                <p className="text-xs font-black uppercase tracking-[0.16em] text-brand-700">{p.name}</p>
                <p className="mt-4 text-4xl font-black leading-none tracking-tight text-ink">
                  {p.currentPriceRwf === 0 ? "Free" : money(p.currentPriceRwf)}
                  {p.billingInterval ? <span className="ml-1 text-sm font-semibold text-muted">/{p.billingInterval === "monthly" ? "month" : p.billingInterval}</span> : null}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-secondary">{p.description}</p>
                <ul className="mt-5 space-y-2.5 text-sm text-secondary">
                  {p.deliverablesList.slice(0,5).map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <CheckIcon />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/list-property" className={`mt-6 inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-bold transition-all active:scale-[0.98] ${featured ? "bg-brand-600 text-white shadow-sm hover:bg-brand-700" : "border border-border-strong text-ink hover:bg-surface-muted"}`}>
                  {p.currentPriceRwf === 0 ? "Start free" : `Choose ${p.name}`}
                </Link>
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-sm text-secondary"><span className="font-semibold text-ink">Enterprise:</span> custom quotation for large portfolios, integrations, onboarding, or dedicated operational support.</p>
      </section>

      <section className="mt-14 grid gap-5 lg:grid-cols-2" aria-label="Service pricing">
        <div className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-8">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-brand-700">Assisted services</p>
          <h2 className="mt-3 text-2xl font-black tracking-tight text-ink sm:text-3xl">Help when you need it</h2>
          <div className="mt-6 space-y-3">
            {assisted.map((p) => (
              <div key={p.key} className="rounded-2xl border border-border bg-surface-muted p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3"><p className="font-bold text-ink">{p.name}</p><p className="font-black text-ink">{p.startingAt ? "From " : ""}{money(p.currentPriceRwf)}</p></div>
                <p className="mt-1 text-sm text-secondary">{p.description}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-8">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-brand-700">Managed services</p>
          <h2 className="mt-3 text-2xl font-black tracking-tight text-ink sm:text-3xl">Let HomeLinka handle more</h2>
          <div className="mt-6 space-y-3">
            {managed.map((p) => (
              <div key={p.key} className="rounded-2xl border border-border bg-surface-muted p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3"><p className="font-bold text-ink">{p.name}</p><p className="font-black text-ink">{money(p.currentPriceRwf)}<span className="ml-1 text-xs font-semibold text-muted">/month</span></p></div>
                <p className="mt-1 text-sm text-secondary">{p.description}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">Managed services are administrative listing-management services. Rent collection, tenant screening, lease negotiation, maintenance supervision, legal representation, physical security, and tenant guarantees are excluded unless separately agreed.</p>
        </div>
      </section>

      <section className="mt-14 grid gap-5 lg:grid-cols-2" aria-label="Renter and promotion pricing">
        <div className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-8">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-brand-700">Renter pricing</p>
          <h2 className="mt-3 text-2xl font-black tracking-tight text-ink sm:text-3xl">Free to browse</h2>
          <div className="mt-6 space-y-2 text-sm text-secondary">
            <p>Browse, search, save, compare, and report suspicious listings: <span className="font-semibold text-ink">Free</span>.</p>
            {unlocks.map((p) => (
              <div key={p.key} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-muted px-4 py-3">
                <span>{p.name}</span><span className="font-bold text-ink">{money(p.currentPriceRwf)}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">A contact unlock gives access to landlord contact details for a specific property after confirmed payment. Previously unlocked contacts remain available per entitlement policy.</p>
        </div>
        <div className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-8">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-brand-700">Promotion & visibility</p>
          <h2 className="mt-3 text-2xl font-black tracking-tight text-ink sm:text-3xl">Stand out fairly</h2>
          <div className="mt-6 space-y-2">
            {promos.map((p) => (
              <div key={p.key} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-muted px-4 py-3 text-sm">
                <span className="text-secondary">{p.name}</span><span className="font-bold text-ink">{money(p.currentPriceRwf)}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">Promotions are labelled, run only for eligible published listings, and do not bypass moderation or create verification status. No guaranteed views or tenants.</p>
        </div>
      </section>

      <section className="mt-14 rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-white p-6 shadow-card sm:p-8" aria-labelledby="important-notes-heading">
        <h2 id="important-notes-heading" className="text-2xl font-black tracking-tight text-ink sm:text-3xl">Important notes</h2>
        <ul className="mt-5 grid gap-3 text-sm leading-relaxed text-secondary md:grid-cols-2">
          <li>• Paid landlord plans are charged for active listings; archived/rented properties are not the same as active published inventory.</li>
          <li>• Subscription expiry preserves property data and history; restrictions apply to new listings/premium features per plan rules.</li>
          <li>• Verification services are paid for work performed, never for guaranteed approval.</li>
          <li>• Pending payments do not unlock contacts or activate paid entitlements.</li>
          <li>• Refunds, cancellations, and service scope follow the published terms and service agreement.</li>
        </ul>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.98]">Start free</Link>
          <Link href="/landlord/billing" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong bg-white px-5 text-sm font-bold text-ink transition-colors hover:bg-surface-muted">Manage plan</Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong bg-white px-5 text-sm font-bold text-ink transition-colors hover:bg-surface-muted">Request assistance / quote</Link>
        </div>
      </section>

      <section className="mt-12 rounded-3xl bg-ink p-8 text-center text-white sm:p-12">
        <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Ready to list your property?</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">Create your HomeLinka listing and connect with renters looking across Rwanda.</p>
        <Link href="/list-property" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-white px-6 text-sm font-black text-ink shadow-lg transition-all hover:-translate-y-0.5 hover:bg-brand-50 active:translate-y-0 active:scale-[0.98]">List your property</Link>
      </section>
    </PublicPage>
  );
}

export default function PricingPage() {
  return <Suspense fallback={<PublicPage><div className="h-56 animate-pulse rounded-3xl bg-surface-muted" /></PublicPage>}><PricingContent /></Suspense>;
}
