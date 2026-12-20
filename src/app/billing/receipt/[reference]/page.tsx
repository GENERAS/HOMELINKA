import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PrintButton } from "@/components/print-button";
import { db } from "@/db";
import { billingTransactions, pricingProducts } from "@/db/schema";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

export const metadata: Metadata = {
  title: "Payment receipt",
  robots: { index: false, follow: false },
};

const STATUS_LABELS: Record<string, string> = {
  completed: "Completed",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
};

const METHOD_LABELS: Record<string, string> = {
  mtn_momo: "MTN MoMo",
  airtel_money: "Airtel Money",
  free_credit: "Free credit",
};

const PURPOSE_LABELS: Record<string, string> = {
  unlock_bundle: "Contact unlock bundle",
  contact_unlock: "Contact unlock",
  subscription: "Subscription",
  service: "Service payment",
  promotion: "Promotion",
};

function formatDate(value: Date | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatMoney(amount: number, currency: string): string {
  return `${amount.toLocaleString("en-US")} ${currency}`;
}

async function ReceiptContent({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const tx = await db.query.billingTransactions.findFirst({
    where: eq(billingTransactions.reference, reference),
  });
  if (!tx) notFound();

  const [seekerPhone, staffSession] = await Promise.all([
    getSeekerPhone(),
    getStaffSession(),
  ]);

  let allowed = false;
  if (seekerPhone && tx.seekerPhone && seekerPhone === tx.seekerPhone) {
    allowed = true;
  }
  if (!allowed && staffSession && sessionCan(staffSession, "payments.view")) {
    allowed = true;
  }
  if (!allowed && seekerPhone && tx.organizationId) {
    const context = await getLandlordContext(seekerPhone);
    if (
      context?.memberships.some(
        (membership) =>
          membership.status === "active" &&
          membership.organizationId === tx.organizationId,
      )
    ) {
      allowed = true;
    }
  }
  if (!allowed) notFound();

  const product = tx.productKey
    ? await db.query.pricingProducts.findFirst({
        where: eq(pricingProducts.key, tx.productKey),
        columns: { name: true },
      })
    : null;

  const statusLabel = STATUS_LABELS[tx.status] ?? tx.status;
  const methodLabel = tx.paymentMethod
    ? (METHOD_LABELS[tx.paymentMethod] ?? tx.paymentMethod)
    : "—";
  const purposeLabel = PURPOSE_LABELS[tx.purpose] ?? tx.purpose;
  const paidOrCreated = tx.paidAt ?? tx.createdAt;

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 underline"
        >
          Home
        </Link>
        <PrintButton />
      </div>

      <article className="rounded-2xl border border-border bg-white p-6 shadow-sm print:border-0 print:p-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <div className="inline-flex rounded-lg bg-white">
              <Image
                src="/homelinka-logo.png"
                alt="HomeLinka"
                width={465}
                height={112}
                priority
                className="h-9 w-auto"
              />
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-600">
              HomeLinka
            </p>
            <h1 className="mt-1 text-2xl font-bold text-ink">Payment receipt</h1>
            <p className="mt-1 text-sm text-muted">
              Official record of your billing transaction.
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Status
            </p>
            <p className="mt-1 inline-flex rounded-full bg-surface-muted px-3 py-1 text-sm font-semibold text-ink">
              {statusLabel}
            </p>
          </div>
        </div>

        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Reference</dt>
            <dd className="mt-1 break-all text-sm font-semibold text-ink">{tx.reference}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Date</dt>
            <dd className="mt-1 text-sm text-ink">{formatDate(paidOrCreated)}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Purpose</dt>
            <dd className="mt-1 text-sm text-ink">{purposeLabel}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Product</dt>
            <dd className="mt-1 text-sm text-ink">{product?.name ?? tx.productKey ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Amount</dt>
            <dd className="mt-1 text-lg font-bold text-ink">{formatMoney(tx.amountRwf, tx.currency)}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Payment method</dt>
            <dd className="mt-1 text-sm text-ink">{methodLabel}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Payer phone</dt>
            <dd className="mt-1 text-sm text-ink">{tx.seekerPhone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Organization</dt>
            <dd className="mt-1 break-all text-sm text-ink">{tx.organizationId ?? "—"}</dd>
          </div>
        </dl>

        <div className="mt-6 rounded-xl bg-surface-muted p-4 text-xs text-muted">
          <p>This receipt confirms the recorded status of the transaction above. For support, contact HomeLinka with the reference number.</p>
        </div>
      </article>
    </main>
  );
}

export default function BillingReceiptPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">
          <div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />
        </main>
      }
    >
      <ReceiptContent params={params} />
    </Suspense>
  );
}
