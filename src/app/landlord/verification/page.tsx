import { desc, eq, inArray, or } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { listings, verificationCases } from "@/db/schema";
import { getPermittedListings } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import {
  Empty,
  Panel,
  StatStrip,
  formatDate,
} from "@/components/landlord/ui";

const CASE_STATUS: Record<string, string> = {
  submitted: "Submitted",
  pending: "Submitted",
  in_review: "In review",
  under_review: "In review",
  requires_more_info: "More information needed",
  info_requested: "More information needed",
  approved: "Approved",
  verified: "Approved",
  rejected: "Rejected",
};

function caseTone(status: string) {
  if (status === "approved" || status === "verified") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (status === "rejected") {
    return "bg-red-50 text-red-700";
  }
  if (status === "requires_more_info" || status === "info_requested") {
    return "bg-amber-50 text-amber-700";
  }
  return "bg-[#E8F5F2] text-[#05584F]";
}

function dateLabel(value: Date | null) {
  return value ? formatDate(value) : "Not yet";
}

async function VerificationPage() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const { context, listingIds } = await getPermittedListings(
    phone,
    "properties.view",
  );
  if (!context) redirect("/landlord/onboarding");

  const caseConditions = [eq(verificationCases.userId, context.user.id)];
  if (listingIds.length > 0) {
    caseConditions.push(inArray(verificationCases.listingId, listingIds));
  }
  const [cases, listingRows] = await Promise.all([
    db
      .select()
      .from(verificationCases)
      .where(or(...caseConditions))
      .orderBy(desc(verificationCases.createdAt))
      .limit(30),
    listingIds.length > 0
      ? db
          .select({
            id: listings.id,
            title: listings.title,
            status: listings.status,
            landlordVerifiedAt: listings.landlordVerifiedAt,
            identityVerifiedAt: listings.identityVerifiedAt,
            propertyVerifiedAt: listings.propertyVerifiedAt,
          })
          .from(listings)
          .where(inArray(listings.id, listingIds))
          .orderBy(desc(listings.createdAt))
      : Promise.resolve([]),
  ]);

  const listingMap = new Map(listingRows.map((listing) => [listing.id, listing]));
  const identityVerified = listingRows.some(
    (listing) => listing.identityVerifiedAt,
  );
  const propertyVerifiedCount = listingRows.filter(
    (listing) => listing.propertyVerifiedAt,
  ).length;

  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Management
        </p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
          Verification center
        </h1>
        <p className="mt-0.5 max-w-2xl text-xs text-[#78847F]">
          Follow landlord, identity, and property verification. Only approved
          checks are shown publicly as trust badges.
        </p>
      </div>

      <StatStrip
        items={[
          {
            label: "Phone number",
            value: context.user.phoneVerifiedAt ? "Verified" : "Pending",
          },
          {
            label: "Identity",
            value: identityVerified ? "Verified" : "Not verified",
          },
          {
            label: "Properties verified",
            value: `${propertyVerifiedCount} of ${listingRows.length}`,
          },
        ]}
      />

      <Panel
        title="Verification cases"
        description="Requests you opened with our verification team."
      >
        {cases.length === 0 ? (
          <Empty
            text="No verification cases yet."
            action={
              <Link
                href="/landlord/support?category=verification"
                className="text-xs font-bold text-[#087E73]"
              >
                Request verification help
              </Link>
            }
          />
        ) : (
          <div className="grid gap-2">
            {cases.map((verificationCase) => {
              const listing = verificationCase.listingId
                ? listingMap.get(verificationCase.listingId)
                : null;
              return (
                <article
                  key={verificationCase.id}
                  className="rounded-lg border border-[#E5EAE7] p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-[#26332F]">
                        {listing?.title ?? "Account verification"}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#78847F]">
                        {verificationCase.subjectType.replaceAll("_", " ")}
                        {" · Opened "}
                        {dateLabel(verificationCase.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${caseTone(verificationCase.status)}`}
                    >
                      {CASE_STATUS[verificationCase.status] ??
                        verificationCase.status}
                    </span>
                  </div>
                  {verificationCase.evidenceSummary && (
                    <p className="mt-1.5 text-xs text-[#5C6964]">
                      {verificationCase.evidenceSummary}
                    </p>
                  )}
                  {verificationCase.decisionReason && (
                    <p className="mt-1.5 rounded-md bg-[#F7F8F7] px-2.5 py-2 text-xs text-[#26332F]">
                      Decision: {verificationCase.decisionReason}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </Panel>

      <Panel
        title="Property checks"
        description="Owner and property verification per listing."
      >
        {listingRows.length === 0 ? (
          <Empty text="Add a property to begin verification." />
        ) : (
          <div className="grid gap-2">
            {listingRows.map((listing) => (
              <div
                key={listing.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5EAE7] p-3.5"
              >
                <div className="min-w-0">
                  <Link
                    href={`/landlord/properties/${listing.id}`}
                    className="text-sm font-bold text-[#26332F] hover:text-[#05584F]"
                  >
                    {listing.title}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-[#78847F]">
                    Owner check: {dateLabel(listing.landlordVerifiedAt)}
                    {" · Property check: "}
                    {dateLabel(listing.propertyVerifiedAt)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    listing.propertyVerifiedAt
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {listing.propertyVerifiedAt
                    ? "Property verified"
                    : "Awaiting check"}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </main>
  );
}

export default function LandlordVerificationPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-60 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-20 animate-pulse rounded-xl bg-[#E5EAE7]"
              />
            ))}
          </div>
          <div className="mt-4 h-48 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <VerificationPage />
    </Suspense>
  );
}
