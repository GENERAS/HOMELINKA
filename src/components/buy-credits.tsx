"use client";
import { useState } from "react";

type Bundle = { key: string; name: string; description: string; unitAmountMinor: number; creditAmount: number | null };

export function BuyCredits({ products }: { products: Bundle[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  async function buy(productKey: string) {
    setBusy(productKey); setMsg(null);
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productKey, paymentMethod: "mtn_momo" }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg(String(data.error ?? "Could not start payment.")); return; }
      if (data.mock && data.reference) {
        const done = await fetch("/api/payments/mock/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: data.reference }) });
        const d2 = await done.json().catch(() => ({}));
        setMsg(done.ok ? "Credits added (mock). Refreshing..." : String(d2.error ?? "Payment failed"));
        if (done.ok) setTimeout(() => window.location.reload(), 800);
        return;
      }
      setMsg(data.pending ? `Payment pending. Reference: ${data.reference}. Confirm on your phone.` : "Payment started.");
    } finally { setBusy(null); }
  }
  if (products.length === 0) return null;
  return (
    <div className="mt-4 rounded-2xl border border-border bg-white p-4">
      <h2 className="text-sm font-bold text-ink">Buy contact credits</h2>
      <p className="mt-1 text-xs text-muted">Credits are used only when you unlock a contact. Payments are confirmed before credits are granted.</p>
      {msg ? <p className="mt-2 text-xs text-secondary">{msg}</p> : null}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {products.map((p) => (
          <div key={p.key} className="rounded-xl border border-border p-3">
            <p className="text-sm font-semibold text-ink">{p.name}</p>
            <p className="text-sm font-bold text-brand-600">{p.unitAmountMinor.toLocaleString("en-US")} RWF <span className="text-xs font-normal text-muted">for {p.creditAmount ?? "?"} unlocks</span></p>
            <p className="mt-1 text-xs text-muted">{p.description}</p>
            <button type="button" disabled={busy === p.key} onClick={() => void buy(p.key)} className="mt-2 inline-flex min-h-10 items-center rounded-lg bg-brand-500 px-3 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-60">{busy === p.key ? "Processing..." : "Buy credits"}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
