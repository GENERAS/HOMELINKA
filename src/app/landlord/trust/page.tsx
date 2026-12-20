import { inArray } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { listings, termsAcceptances } from "@/db/schema";
import { getPermittedListings } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import {
  Panel,
  StatStrip,
  formatDate,
} from "@/components/landlord/ui";

function dateLabel(value: Date | null) {
  return value ? formatDate(value) : "Not verified";
}

async function TrustPage() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const { context, listingIds } = await getPermittedListings(
    phone,
    "properties.view",
  );
  if (!context) redirect("/landlord/onboarding");

  const [listingRows, acceptedTerms] = await Promise.all([
    listingIds.length > 0
      ? db
          .select({
            id: listings.id,
            status: listings.status,
            identityVerifiedAt: listings.identityVerifiedAt,
            propertyVerifiedAt: listings.propertyVerifiedAt,
          })
          .from(listings)
          .where(inArray(listings.id, listingIds))
      : Promise.resolve([]),
    db
      .select()
      .from(termsAcceptances)
      .where(inArray(termsAcceptances.userId, [context.user.id])),
  ]);

  const identityVerified = listingRows.some(
    (listing) => listing.identityVerifiedAt,
  );
  const verifiedProperties = listingRows.filter(
    (listing) => listing.propertyVerifiedAt,
  ).length;
  const availableListings = listingRows.filter(
    (listing) => listing.status === "available",
  ).length;
  const organization =
    context.memberships.find((membership) => membership.role === "owner") ??
    context.memberships[0];

  return (
    <main className="mx-auto w-full max-w-[1000px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Account
        </p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
          Trust profile
        </h1>
        <p className="mt-0.5 max-w-2xl text-xs text-[#78847F]">
          The checks seekers use to decide whether a listing is safe and real.
          Private documents and internal notes are never shown here.
        </p>
      </div>

      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
              Landlord account
            </p>
            <h2 className="mt-0.5 text-lg font-black text-[#26332F]">
              {context.user.fullName ??
                organization?.organizationName ??
                "Landlord"}
            </h2>
            <p className="mt-0.5 text-xs text-[#78847F]">
              {organization?.organizationName ?? "No portfolio"} ·{" "}
              {organization?.role === "owner" ? "Owner" : "Representative"}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
              identityVerified
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {identityVerified ? "Identity verified" : "Verification pending"}
          </span>
        </div>
      </Panel>

      <StatStrip
        items={[
          {
            label: "Phone number",
            value: dateLabel(context.user.phoneVerifiedAt),
          },
          {
            label: "Verified properties",
            value: `${verifiedProperties} of ${listingRows.length}`,
          },
          {
            label: "Available listings",
            value: availableListings.toLocaleString("en-US"),
          },
        ]}
      />

      <Panel
        title="What builds trust"
        description="Complete these checks to strengthen your profile."
      >
        <div className="grid gap-2">
          {[
            {
              title: "Verified phone number",
              body: "Seekers only contact accounts confirmed by SMS.",
              done: Boolean(context.user.phoneVerifiedAt),
            },
            {
              title: "Identity reviewed",
              body: "Our team confirms the person responsible for the listing.",
              done: identityVerified,
            },
            {
              title: "Property checked",
              body: "A property check confirms the home exists and the photos match.",
              done: verifiedProperties > 0,
            },
            {
              title: "Terms accepted",
              body: "You accepted the landlord terms, listing rules, and privacy notice.",
              done: acceptedTerms.length >= 3,
            },
            {
              title: "Keep availability current",
              body: "Confirm vacant homes regularly so seekers do not waste a trip.",
              done: availableListings > 0,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-lg border border-[#E5EAE7] p-3.5"
            >
              <span
                aria-hidden
                className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-black ${
                  item.done
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {item.done ? "✓" : "!"}
              </span>
              <div>
                <h3 className="text-xs font-black text-[#26332F]">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#5C6964]">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/landlord/verification"
          className="inline-flex min-h-10 items-center rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62]"
        >
          Open verification center
        </Link>
        <Link
          href="/landlord/terms"
          className="inline-flex min-h-10 items-center rounded-lg border border-[#D7DEDA] bg-white px-4 text-sm font-semibold text-[#26332F] hover:bg-[#F7F8F7]"
        >
          View accepted terms
        </Link>
      </div>
    </main>
  );
}

export default function LandlordTrustPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1000px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-32 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <TrustPage />
    </Suspense>
  );
}
