import { and, desc, eq, inArray } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SeekerSignOut } from "@/components/seeker-sign-out";
import { BuyCredits } from "@/components/buy-credits";
import { SiteHeader } from "@/components/site-header";
import { db } from "@/db";
import { listPricingProducts } from "@/lib/billing/service";
import { billingTransactions, contactCreditLedgers, listings, seekers, unlocks } from "@/db/schema";
import { toWhatsAppNumber } from "@/lib/phone";
import { getSeekerPhone } from "@/lib/seeker-session";

export const metadata: Metadata = {
  title: "My unlocks",
  robots: { index: false, follow: false },
};

const PAYMENT_LABELS: Record<string, string> = {
  mtn_momo: "MTN MoMo",
  airtel_money: "Airtel Money",
  free_credit: "Free credit",
};

const STATUS_LABELS: Record<string, string> = {
  available: "Available",
  rented: "Marked rented",
  under_review: "Under review",
  expired: "Needs reconfirmation",
  pending: "Pending review",
};

const BILLING_STATUS_LABELS: Record<string, string> = {
  completed: "Completed",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
};

const BILLING_PURPOSE_LABELS: Record<string, string> = {
  unlock_bundle: "Unlock bundle",
  contact_unlock: "Contact unlock",
};

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

async function UnlocksContent() {
  const phone = await getSeekerPhone();

  if (!phone) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 xl:px-8">
          <h1 className="text-xl font-bold text-ink ">
            My unlocks
          </h1>
          <p className="mt-2 text-sm text-muted">
            Verify the phone number you used to unlock a room. We will show every
            landlord contact you already paid for, so you never pay twice.
          </p>
          <Link
            href="/restore"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Verify my phone
          </Link>
        </main>
      </>
    );
  }

  const [seeker, items, creditProducts, billingHistory, creditLedger] = await Promise.all([
    db.query.seekers.findFirst({
      where: eq(seekers.phoneNumber, phone),
      columns: { freeUnlockCredits: true, isBlocked: true },
    }),
    db
      .select({
        unlockId: unlocks.id,
        listingId: listings.id,
        title: listings.title,
        villageName: listings.villageName,
        sectorName: listings.sectorName,
        districtName: listings.districtName,
        propertyType: listings.propertyType,
        rentRwf: listings.rentRwf,
        listingStatus: listings.status,
        landlordName: listings.landlordName,
        landlordPhone: listings.landlordPhone,
        directions: listings.hiddenDirections,
        amountRwf: unlocks.amountRwf,
        paymentMethod: unlocks.paymentMethod,
        reference: unlocks.gatewayReference,
        unlockedAt: unlocks.createdAt,
      })
      .from(unlocks)
      .innerJoin(listings, eq(unlocks.listingId, listings.id))
      .where(
        and(
          eq(unlocks.seekerPhone, phone),
          eq(unlocks.status, "completed"),
        ),
      )
      .orderBy(desc(unlocks.createdAt)),
    listPricingProducts(true).then((products) => products.filter((p) => p.category === "renter_bundle").map((p) => ({ key: p.key, name: p.name, description: p.description ?? "", unitAmountMinor: p.currentPriceRwf, creditAmount: p.creditAmount }))),
    db
      .select({
        id: billingTransactions.id,
        reference: billingTransactions.reference,
        purpose: billingTransactions.purpose,
        productKey: billingTransactions.productKey,
        amountRwf: billingTransactions.amountRwf,
        status: billingTransactions.status,
        paymentMethod: billingTransactions.paymentMethod,
        createdAt: billingTransactions.createdAt,
      })
      .from(billingTransactions)
      .where(
        and(
          eq(billingTransactions.seekerPhone, phone),
          inArray(billingTransactions.purpose, ["unlock_bundle", "contact_unlock"]),
        ),
      )
      .orderBy(desc(billingTransactions.createdAt))
      .limit(20),
    db
      .select({
        id: contactCreditLedgers.id,
        delta: contactCreditLedgers.delta,
        balanceAfter: contactCreditLedgers.balanceAfter,
        reason: contactCreditLedgers.reason,
        createdAt: contactCreditLedgers.createdAt,
      })
      .from(contactCreditLedgers)
      .where(eq(contactCreditLedgers.seekerPhone, phone))
      .orderBy(desc(contactCreditLedgers.createdAt))
      .limit(12),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 xl:px-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 ">
              Renter workspace
            </p>
            <h1 className="text-xl font-bold text-ink ">
              My unlocks
            </h1>
            <p className="mt-1 text-sm text-muted">
              Signed in as {phone}. Contacts stay available here.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-xs font-semibold text-secondary hover:bg-surface-muted  "
            >
              Account
            </Link>
            <SeekerSignOut />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-600  ">
            {items.length} unlocked {items.length === 1 ? "room" : "rooms"}
          </span>
          <span className="rounded-full bg-surface-muted px-3 py-1.5 text-secondary  ">
            {seeker?.freeUnlockCredits ?? 0} free credits
          </span>
          {seeker?.isBlocked && (
            <span className="rounded-full bg-red-50 px-3 py-1.5 text-red-700  ">
              Account restricted - contact support
            </span>
          )}
        </div>

        <BuyCredits products={creditProducts} />

        <section className="mt-5 rounded-2xl border border-border bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Billing history</h2>
              <p className="mt-1 text-xs text-muted">Your recent payments and credit changes.</p>
            </div>
          </div>
          {billingHistory.length === 0 && creditLedger.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No billing activity yet.</p>
          ) : (
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Payments</p>
                {billingHistory.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">No payments yet.</p>
                ) : (
                  <div className="mt-2 overflow-x-auto">
                    <table className="min-w-full text-left text-xs">
                      <thead className="text-muted">
                        <tr className="border-b border-border">
                          <th className="py-2 pr-3 font-semibold">Date</th>
                          <th className="py-2 pr-3 font-semibold">Item</th>
                          <th className="py-2 pr-3 font-semibold">Amount</th>
                          <th className="py-2 pr-3 font-semibold">Status</th>
                          <th className="py-2 font-semibold">Receipt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {billingHistory.map((tx) => (
                          <tr key={tx.id} className="border-b border-border/70 align-top">
                            <td className="py-2 pr-3 text-secondary">{formatDate(tx.createdAt)}</td>
                            <td className="py-2 pr-3 text-ink">
                              <p className="font-medium">{BILLING_PURPOSE_LABELS[tx.purpose] ?? tx.purpose}</p>
                              <p className="text-[11px] text-muted">{tx.productKey ?? "—"}</p>
                            </td>
                            <td className="py-2 pr-3 text-ink">{tx.amountRwf.toLocaleString("en-US")} RWF</td>
                            <td className="py-2 pr-3 text-secondary">
                              <p>{BILLING_STATUS_LABELS[tx.status] ?? tx.status}</p>
                              <p className="text-[11px] text-muted">{tx.paymentMethod ? (PAYMENT_LABELS[tx.paymentMethod] ?? tx.paymentMethod) : "—"}</p>
                            </td>
                            <td className="py-2">
                              {tx.reference ? (
                                <Link href={`/billing/receipt/${tx.reference}`} className="inline-flex min-h-11 items-center font-semibold text-brand-600 underline">
                                  View
                                </Link>
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Credit ledger</p>
                {creditLedger.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">No credit changes yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {creditLedger.map((entry) => (
                      <li key={entry.id} className="rounded-xl border border-border p-3 text-xs">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-semibold text-ink">{entry.delta > 0 ? `+${entry.delta}` : entry.delta} credit{Math.abs(entry.delta) === 1 ? "" : "s"}</p>
                          <p className="text-muted">{formatDate(entry.createdAt)}</p>
                        </div>
                        <p className="mt-1 text-secondary">{entry.reason.replaceAll("_", " ")}</p>
                        <p className="mt-1 text-muted">Balance after: {entry.balanceAfter ?? "—"}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>

        {items.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-border-strong p-8 text-center ">
            <p className="text-sm text-muted">
              No unlocks yet. When you unlock a landlord contact, it appears here.
            </p>
            <Link
              href="/"
              className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 underline "
            >
              Browse rooms
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {items.map((item) => {
              const area = [
                item.villageName,
                item.sectorName,
                item.districtName,
              ]
                .filter(Boolean)
                .join(", ");
              const unavailable = item.listingStatus !== "available";
              return (
                <article
                  key={item.unlockId}
                  className="rounded-2xl border border-border bg-white p-4  "
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/listings/${item.listingId}`}
                        className="inline-flex min-h-11 items-center font-semibold text-ink hover:underline "
                      >
                        {item.title}
                      </Link>
                      <p className="text-sm text-muted">{area}</p>
                      <p className="mt-1 text-xs text-muted">
                        Unlocked {formatDate(item.unlockedAt)} -{" "}
                        {PAYMENT_LABELS[item.paymentMethod] ??
                          item.paymentMethod}
                        {item.amountRwf > 0
                          ? ` - ${item.amountRwf.toLocaleString("en-US")} RWF`
                          : ""}
                        {item.reference ? ` - Ref ${item.reference}` : ""}
                      </p>
                    </div>
                    <span
                      className={
                        "rounded-full px-2.5 py-1 text-[11px] font-semibold " +
                        (unavailable
                          ? "bg-amber-50 text-amber-700  "
                          : "bg-brand-50 text-brand-600  ")
                      }
                    >
                      {STATUS_LABELS[item.listingStatus] ?? item.listingStatus}
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl bg-surface-muted p-3 ">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Landlord
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-ink ">
                      {item.landlordName} - {item.landlordPhone}
                    </p>
                    {item.directions && (
                      <p className="mt-1 text-xs text-secondary ">
                        Directions: {item.directions}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a
                        href={`tel:${item.landlordPhone}`}
                        className="inline-flex min-h-11 items-center rounded-lg bg-brand-500 px-3 text-xs font-semibold text-white hover:bg-brand-600"
                      >
                        Call landlord
                      </a>
                      <a
                        href={`https://wa.me/${toWhatsAppNumber(item.landlordPhone)}?text=${encodeURIComponent(
                          `Hello ${item.landlordName}, I found your room "${item.title}" on HomeLinka. Is it still available?`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center rounded-lg border border-brand-500 px-3 text-xs font-semibold text-brand-600 hover:bg-brand-50   "
                      >
                        WhatsApp
                      </a>
                      <Link
                        href={`/listings/${item.listingId}`}
                        className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-xs font-semibold text-secondary hover:bg-surface-muted  "
                      >
                        View listing
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}

export default function MyUnlocksPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 xl:px-8">
          <div className="h-40 animate-pulse rounded-2xl bg-surface-muted " />
        </main>
      }
    >
      <UnlocksContent />
    </Suspense>
  );
}


