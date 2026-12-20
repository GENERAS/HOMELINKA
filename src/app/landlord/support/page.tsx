import { desc, eq, inArray, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { listings, supportTickets } from "@/db/schema";
import {
  getLandlordContext,
  getPermittedListings,
} from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Empty, formatDate } from "@/components/landlord/ui";

import { SupportForm } from "./support-form";

const CATEGORY_LABELS: Record<string, string> = {
  general: "General question",
  listing: "Listing issue",
  payment: "Payment or unlock",
  account: "Account access",
  verification: "Verification",
  appeal: "Appeal a decision",
  technical: "Technical problem",
};

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  waiting: "Waiting on you",
  pending: "Open",
  assigned: "In progress",
  resolved: "Resolved",
  closed: "Closed",
};

function statusClass(status: string) {
  if (status === "resolved" || status === "closed") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (status === "waiting" || status === "pending") {
    return "bg-amber-50 text-amber-700";
  }
  return "bg-[#E8F5F2] text-[#05584F]";
}

async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string; category?: string }>;
}) {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");

  const { listing: requestedListing, category: requestedCategory } =
    await searchParams;
  const { listingIds } = await getPermittedListings(phone, "properties.view");

  const [tickets, accessibleListings] = await Promise.all([
    db
      .select()
      .from(supportTickets)
      .where(
        or(
          eq(supportTickets.userId, context.user.id),
          eq(supportTickets.requesterPhone, phone),
        ),
      )
      .orderBy(desc(supportTickets.createdAt))
      .limit(30),
    listingIds.length > 0
      ? db
          .select({ id: listings.id, title: listings.title })
          .from(listings)
          .where(inArray(listings.id, listingIds))
          .orderBy(desc(listings.createdAt))
      : Promise.resolve([]),
  ]);

  const listingTitles = new Map(
    accessibleListings.map((listing) => [listing.id, listing.title]),
  );
  const defaultListingId =
    requestedListing && listingTitles.has(requestedListing)
      ? requestedListing
      : "";
  const defaultCategory =
    requestedCategory && CATEGORY_LABELS[requestedCategory]
      ? requestedCategory
      : "";

  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Support
        </p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
          Support and appeals
        </h1>
        <p className="mt-0.5 max-w-2xl text-xs text-[#78847F]">
          Ask for help, report a listing problem, or appeal a moderation or
          verification decision. Our team replies within 48 hours.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <SupportForm
          listings={accessibleListings}
          defaultListingId={defaultListingId}
          defaultCategory={defaultCategory}
        />

        <section aria-labelledby="support-history" className="space-y-2">
          <h2 id="support-history" className="text-sm font-black text-[#26332F]">
            Your requests
          </h2>
          {tickets.length === 0 ? (
            <Empty text="No support requests yet. Use the form to start one." />
          ) : (
            <div className="grid gap-2">
              {tickets.map((ticket) => (
                <article
                  key={ticket.id}
                  className="rounded-xl border border-[#E5EAE7] bg-white p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-[#9AA5A0]">
                        {ticket.ticketNumber}
                      </p>
                      <h3 className="mt-0.5 text-sm font-black text-[#26332F]">
                        {ticket.subject}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusClass(ticket.status)}`}
                    >
                      {STATUS_LABELS[ticket.status] ?? ticket.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#78847F]">
                    {CATEGORY_LABELS[ticket.category] ?? ticket.category}
                    {ticket.listingId && listingTitles.get(ticket.listingId)
                      ? ` · ${listingTitles.get(ticket.listingId)}`
                      : ""}
                    {" · "}
                    {formatDate(ticket.createdAt, true)}
                  </p>
                  <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-xs text-[#5C6964]">
                    {ticket.description}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default function LandlordSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string; category?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="h-72 animate-pulse rounded-xl bg-[#E5EAE7]" />
            <div className="h-72 animate-pulse rounded-xl bg-[#E5EAE7]" />
          </div>
        </main>
      }
    >
      <SupportPage searchParams={searchParams} />
    </Suspense>
  );
}
