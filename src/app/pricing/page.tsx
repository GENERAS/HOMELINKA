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

async function PricingContent() {
  const products = await listPricingProducts(true);
  const plans = products.filter((p) => p.category === "landlord_plan");
  const assisted = products.filter((p) => p.category === "assisted_service");
  const managed = products.filter((p) => p.category === "managed_service");
  const promos = products.filter((p) => p.category === "promotion");
  const unlocks = products.filter((p) => p.category === "renter_unlock");

  return (
    <PublicPage>
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Pricing</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">Choose how you manage your properties</h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-secondary">Start free. Get assistance when you need it. Let HomeLinka handle more when you are busy. Browsing is free for renters; you only pay when you choose a paid service or contact unlock.</p>

      <section className="mt-6">
        <h2 className="text-lg font-semibold text-ink">Landlord plans</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {plans.filter(p => p.key !== "plan_enterprise").map((p) => (
            <div key={p.key} className="rounded-2xl border border-border bg-white p-4">
              <p className="text-sm font-semibold text-ink">{p.name}</p>
              <p className="mt-2 text-2xl font-black text-ink">{p.currentPriceRwf === 0 ? "Free" : money(p.currentPriceRwf)}{p.billingInterval ? <span className="ml-1 text-sm font-medium text-muted">/{p.billingInterval === "monthly" ? "month" : p.billingInterval}</span> : null}</p>
              <p className="mt-2 text-sm text-secondary">{p.description}</p>
              <ul className="mt-3 space-y-1 text-xs text-secondary">{p.deliverablesList.slice(0,5).map((d) => <li key={d}>• {d}</li>)}</ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-secondary"><span className="font-semibold text-ink">Enterprise:</span> custom quotation for large portfolios, integrations, onboarding, or dedicated operational support.</p>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Assisted services</p>
          <div className="mt-3 space-y-3">
            {assisted.map((p) => (
              <div key={p.key} className="rounded-xl bg-surface-muted p-3">
                <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-semibold text-ink">{p.name}</p><p className="text-sm font-bold text-ink">{p.startingAt ? "From " : ""}{money(p.currentPriceRwf)}</p></div>
                <p className="mt-1 text-xs text-secondary">{p.description}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Managed services</p>
          <div className="mt-3 space-y-3">
            {managed.map((p) => (
              <div key={p.key} className="rounded-xl bg-surface-muted p-3">
                <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-semibold text-ink">{p.name}</p><p className="text-sm font-bold text-ink">{money(p.currentPriceRwf)}<span className="text-xs font-medium text-muted">/month</span></p></div>
                <p className="mt-1 text-xs text-secondary">{p.description}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Managed services are administrative listing-management services. Rent collection, tenant screening, lease negotiation, maintenance supervision, legal representation, physical security, and tenant guarantees are excluded unless separately agreed.</p>
        </div>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Renter pricing</p>
          <div className="mt-3 space-y-2 text-sm text-secondary">
            <p>Browse, search, save, compare, and report suspicious listings: <span className="font-semibold text-ink">Free</span>.</p>
            {unlocks.map((p) => (
              <div key={p.key} className="flex items-center justify-between gap-3 rounded-xl bg-surface-muted px-3 py-2">
                <span>{p.name}</span><span className="font-semibold text-ink">{money(p.currentPriceRwf)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">A contact unlock gives access to landlord contact details for a specific property after confirmed payment. Previously unlocked contacts remain available per entitlement policy.</p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Promotion & visibility</p>
          <div className="mt-3 space-y-2">
            {promos.map((p) => (
              <div key={p.key} className="flex items-center justify-between gap-3 rounded-xl bg-surface-muted px-3 py-2 text-sm">
                <span className="text-secondary">{p.name}</span><span className="font-semibold text-ink">{money(p.currentPriceRwf)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Promotions are labelled, run only for eligible published listings, and do not bypass moderation or create verification status. No guaranteed views or tenants.</p>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-border bg-white p-5">
        <h2 className="text-base font-semibold text-ink">Important notes</h2>
        <ul className="mt-3 space-y-1 text-sm text-secondary">
          <li>• Paid landlord plans are charged for active listings; archived/rented properties are not the same as active published inventory.</li>
          <li>• Subscription expiry preserves property data and history; restrictions apply to new listings/premium features per plan rules.</li>
          <li>• Verification services are paid for work performed, never for guaranteed approval.</li>
          <li>• Pending payments do not unlock contacts or activate paid entitlements.</li>
          <li>• Refunds, cancellations, and service scope follow the published terms and service agreement.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Start free</Link>
          <Link href="/landlord/billing" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">Manage plan</Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">Request assistance / quote</Link>
        </div>
      </section>
    </PublicPage>
  );
}

export default function PricingPage() {
  return <Suspense fallback={<PublicPage><div className="h-56 animate-pulse rounded-2xl bg-surface-muted" /></PublicPage>}><PricingContent /></Suspense>;
}

