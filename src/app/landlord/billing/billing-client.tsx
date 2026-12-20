"use client";

import Link from "next/link";
import { useState } from "react";

type Product = { key: string; name: string; description: string; category: string; kind: string; billingInterval: string | null; unitAmountMinor: number; isQuoteBased: boolean; startingAt: boolean; activeListingLimit: number | null; includedUnits: number | null; creditAmount: number | null; deliverables: string[]; exclusions: string[] };
type ListingOption = { id: string; title: string; area: string };
type Order = { id: string; productKey: string; status: string; paymentStatus: string; fulfillmentStatus: string; amountRwf: number; createdAt: string };
type Campaign = { id: string; listingId: string; listingTitle: string; productKey: string; status: string; amountRwf: number; startsAt: string | null; endsAt: string | null };
type Tx = { id: string; reference: string; productKey: string | null; purpose: string; status: string; amountRwf: number; createdAt: string };

function money(v: number) { return `${v.toLocaleString("en-US")} RWF`; }

export function LandlordBillingClient({ organizationId, plan, activeCount, products, listings, orders, campaigns, transactions }: { organizationId: string; plan: { planKey: string; planName: string; activeListingLimit: number | null; expiresAt: Date | null; status: string }; activeCount: number; products: Product[]; listings: ListingOption[]; orders: Order[]; campaigns: Campaign[]; transactions: Tx[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [promoListing, setPromoListing] = useState(listings[0]?.id ?? "");

  async function buy(productKey: string, listingId?: string) {
    setBusy(productKey + (listingId ?? "")); setMsg(null);
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productKey, organizationId, listingId, paymentMethod: "mtn_momo" }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg(String(data.error ?? "Could not start payment.")); return; }
      if (data.mock && data.reference) {
        const done = await fetch("/api/payments/mock/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: data.reference }) });
        const d2 = await done.json().catch(() => ({}));
        setMsg(done.ok ? "Payment completed (mock). Refreshing..." : String(d2.error ?? "Mock payment failed"));
        if (done.ok) setTimeout(() => window.location.reload(), 800);
        return;
      }
      setMsg(data.pending ? `Payment pending. Reference: ${data.reference}. Confirm on your phone.` : "Payment started.");
    } finally { setBusy(null); }
  }

  const plans = products.filter((p) => p.category === "landlord_plan" && p.key !== "plan_free");
  const services = products.filter((p) => p.category === "assisted_service" || p.category === "managed_service");
  const promos = products.filter((p) => p.category === "promotion");

  return (
    <main className="mx-auto w-full max-w-[1100px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">Workspace</p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F]">Plans & Services</h1>
        <p className="mt-1 text-sm text-[#78847F]">Manage your plan, buy services, and track payments. Real charges only happen through confirmed payment.</p>
      </div>
      {msg ? <div className="rounded-xl border border-[#D7DEDA] bg-white px-4 py-3 text-sm text-[#26332F]">{msg}</div> : null}

      <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
        <h2 className="text-sm font-bold text-[#26332F]">Current plan</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F7F8F7] p-3"><p className="text-[11px] text-[#78847F]">Plan</p><p className="mt-1 text-lg font-black text-[#26332F]">{plan.planName}</p><p className="text-xs text-[#78847F] capitalize">{plan.status}</p></div>
          <div className="rounded-xl bg-[#F7F8F7] p-3"><p className="text-[11px] text-[#78847F]">Active listings used</p><p className="mt-1 text-lg font-black text-[#26332F]">{activeCount}{plan.activeListingLimit != null ? ` / ${plan.activeListingLimit}` : " / Custom"}</p></div>
          <div className="rounded-xl bg-[#F7F8F7] p-3"><p className="text-[11px] text-[#78847F]">Renews / ends</p><p className="mt-1 text-sm font-bold text-[#26332F]">{plan.expiresAt ? new Date(plan.expiresAt).toLocaleDateString() : "No expiry (free)"}</p></div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
        <h2 className="text-sm font-bold text-[#26332F]">Upgrade plan</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.key} className="rounded-xl border border-[#E5EAE7] p-4">
              <p className="font-bold text-[#26332F]">{p.name}</p>
              <p className="mt-1 text-xl font-black text-[#26332F]">{p.isQuoteBased ? "Custom quote" : money(p.unitAmountMinor)}{p.billingInterval ? <span className="text-xs font-medium text-[#78847F]">/month</span> : null}</p>
              <p className="mt-2 text-xs text-[#78847F]">{p.description}</p>
              <p className="mt-2 text-xs text-[#78847F]">{p.activeListingLimit ? `Up to ${p.activeListingLimit} active listings` : "Custom limits"}</p>
              {!p.isQuoteBased ? <button type="button" disabled={busy === p.key} onClick={() => void buy(p.key)} className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-[#087E73] px-3 text-sm font-semibold text-white hover:bg-[#066B62] disabled:opacity-60">{busy === p.key ? "Processing..." : "Buy / upgrade"}</button> : <Link href="/contact" className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-[#D7DEDA] px-3 text-sm font-semibold text-[#26332F]">Request quote</Link>}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
        <h2 className="text-sm font-bold text-[#26332F]">Services</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {services.map((p) => (
            <div key={p.key} className="rounded-xl border border-[#E5EAE7] p-4">
              <div className="flex items-baseline justify-between gap-3"><p className="font-bold text-[#26332F]">{p.name}</p><p className="text-sm font-bold text-[#05584F]">{p.startingAt ? "From " : ""}{money(p.unitAmountMinor)}</p></div>
              <p className="mt-1 text-xs text-[#78847F]">{p.description}</p>
              {!p.isQuoteBased ? <button type="button" disabled={busy === p.key} onClick={() => void buy(p.key)} className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-[#087E73] px-3 text-sm font-semibold text-white hover:bg-[#066B62] disabled:opacity-60">{busy === p.key ? "Processing..." : "Request & pay"}</button> : <Link href="/contact" className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-[#D7DEDA] px-3 text-sm font-semibold text-[#26332F]">Request quote</Link>}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#26332F]">Promotion</h2>
            <p className="mt-1 text-xs text-[#78847F]">Promotions are labelled and never bypass moderation or verification.</p>
          </div>
          {listings.length === 0 ? <Link href="/landlord/properties" className="text-xs font-semibold text-[#087E73] underline">Add an available listing first</Link> : null}
        </div>
        {listings.length > 0 ? (
          <label className="mt-3 block max-w-md text-xs text-[#78847F]">Listing to promote
            <select value={promoListing} onChange={(e) => setPromoListing(e.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-[#D7DEDA] bg-white px-3 text-sm text-[#26332F]">
              {listings.map((l) => <option key={l.id} value={l.id}>{l.title}{l.area ? ` (${l.area})` : ""}</option>)}
            </select>
          </label>
        ) : null}
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {promos.map((p) => (
            <div key={p.key} className="rounded-xl border border-[#E5EAE7] p-4">
              <p className="font-bold text-[#26332F]">{p.name}</p>
              <p className="mt-1 text-lg font-black text-[#26332F]">{money(p.unitAmountMinor)}</p>
              <p className="mt-2 text-xs text-[#78847F]">{p.description}</p>
              <button type="button" disabled={busy === p.key + promoListing || listings.length === 0 || !promoListing} onClick={() => void buy(p.key, promoListing)} className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-[#087E73] px-3 text-sm font-semibold text-white hover:bg-[#066B62] disabled:opacity-60">{busy === p.key + promoListing ? "Processing..." : "Buy promotion"}</button>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
          <h2 className="text-sm font-bold text-[#26332F]">Promotion campaigns</h2>
          <div className="mt-3 space-y-2 text-xs">{campaigns.length === 0 ? <p className="text-[#78847F]">No promotion campaigns yet.</p> : campaigns.map((c) => <div key={c.id} className="flex items-center justify-between gap-3 border-b border-[#F1F4F2] pb-2"><div><p className="font-semibold text-[#26332F]">{c.productKey}</p><p className="text-[#78847F]">{c.listingTitle} • {c.status}{c.endsAt ? ` • ends ${new Date(c.endsAt).toLocaleDateString()}` : ""}</p></div><p className="font-semibold text-[#26332F]">{money(c.amountRwf)}</p></div>)}</div>
        </div>
        <div className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
          <h2 className="text-sm font-bold text-[#26332F]">Recent payments</h2>
          <div className="mt-3 space-y-2 text-xs">{transactions.length === 0 ? <p className="text-[#78847F]">No payments yet.</p> : transactions.map((t) => <div key={t.id} className="flex items-center justify-between gap-3 border-b border-[#F1F4F2] pb-2"><div><p className="font-semibold text-[#26332F]">{t.productKey ?? t.purpose}</p><p className="text-[#78847F]">{t.status} • <Link href={`/billing/receipt/${t.reference}`} className="underline">{t.reference}</Link></p></div><p className="font-semibold text-[#26332F]">{money(t.amountRwf)}</p></div>)}</div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
        <h2 className="text-sm font-bold text-[#26332F]">Recent service orders</h2>
        <div className="mt-3 space-y-2 text-xs">{orders.length === 0 ? <p className="text-[#78847F]">No service orders yet.</p> : orders.map((o) => <div key={o.id} className="flex items-center justify-between gap-3 border-b border-[#F1F4F2] pb-2"><div><p className="font-semibold text-[#26332F]">{o.productKey}</p><p className="text-[#78847F]">{o.status} / {o.paymentStatus} / {o.fulfillmentStatus}</p></div><p className="font-semibold text-[#26332F]">{money(o.amountRwf)}</p></div>)}</div>
      </section>
    </main>
  );
}
