import Link from "next/link";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";

import {
  ageInHours,
  formatRwf,
  listingReference,
  loadFirstListingImages,
  loadSuspiciousListings,
  moderationStatusLabel,
  moderationStatusTone,
  moderatorPermissions,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { ListingQuickActions } from "../moderator-actions";
import { Badge, EmptyState, PageHeader } from "../ui";

export const metadata = { title: "Suspicious listings" };

async function SuspiciousResults() {
  const session = await getStaffSession();
  if (!session) return null;
  const [listings, permissions] = await Promise.all([
    loadSuspiciousListings(session),
    Promise.resolve(moderatorPermissions(session)),
  ]);
  const images = await loadFirstListingImages(
    listings.map((listing) => listing.id),
  );

  return (
    <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
        <p className="text-xs font-bold text-[#26332F]">
          Risk signals combine existing reports, flags and listing quality.
        </p>
        <p className="mt-1 text-xs leading-5 text-[#78847F]">
          Escalating creates a supervisor review request and flags the listing.
          Clear a flag only after checking the property, landlord and any renter
          reports.
        </p>
      </div>

      {listings.length === 0 ? (
        <EmptyState
          title="No suspicious listings"
          description="There are no active flags, renter reports or serious completeness risks in your moderation scope."
          actionHref="/moderator/reports"
          actionLabel="Open reported listings"
        />
      ) : (
        <div className="space-y-3">
          {listings.map((listing) => {
            const image = images.get(listing.id);
            return (
              <article
                key={listing.id}
                className="rounded-2xl border border-[#E5EAE7] bg-white p-3 shadow-[0_1px_2px_rgba(38,51,47,0.04)] sm:p-4"
              >
                <div className="flex gap-3">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image}
                      alt=""
                      className="h-24 w-24 shrink-0 rounded-xl border border-[#E5EAE7] object-cover sm:h-28 sm:w-32"
                    />
                  ) : (
                    <div className="grid h-24 w-24 shrink-0 place-items-center rounded-xl border border-dashed border-[#D9E2DD] bg-[#F7F8F7] text-xs font-bold text-[#9AA5A0] sm:h-28 sm:w-32">
                      No photo
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                          {listingReference(listing.id)} ·{" "}
                          {ageInHours(listing.createdAt)}h old
                        </p>
                        <Link
                          href={`/moderator/listings/${listing.id}`}
                          className="mt-0.5 block truncate text-sm font-black text-[#26332F] hover:text-[#087E73]"
                        >
                          {listing.title}
                        </Link>
                        <p className="truncate text-xs text-[#78847F]">
                          {[
                            listing.neighborhood,
                            listing.sectorName,
                            listing.districtName,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Location not recorded"}
                        </p>
                      </div>
                      <Badge tone={moderationStatusTone(listing.status)}>
                        {moderationStatusLabel(listing.status)}
                      </Badge>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#78847F]">
                      <span className="font-bold text-[#26332F]">
                        {formatRwf(listing.rentRwf)}
                      </span>
                      <AccommodationBadge mode={listing.accommodationMode} />
                      <span>
                        {listing.mediaCount} photo
                        {listing.mediaCount === 1 ? "" : "s"}
                      </span>
                      <span>{listing.landlordName}</span>
                      <span>{listing.landlordPhone}</span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {listing.suspicionReasons.map((reason) => (
                        <Badge key={reason} tone="coral">
                          {reason}
                        </Badge>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/moderator/listings/${listing.id}`}
                        className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
                      >
                        Review listing
                      </Link>
                      <ListingQuickActions
                        listingId={listing.id}
                        status={listing.status}
                        flagged={listing.flagged}
                        mode="suspicious"
                        canReject={permissions.canReject}
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ModeratorSuspiciousPage() {
  return (
    <>
      <PageHeader
        eyebrow="Trust and safety"
        title="Suspicious listings"
        description="Listings with fraud, safety or completeness risk signals. Use escalation when the case needs a supervisor or security review."
        actions={
          <Link
            href="/moderator/reports"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Reported listings
          </Link>
        }
      />
      <Suspense
        fallback={
          <div className="px-4 py-6 sm:px-6 lg:px-8">
            <div className="h-40 animate-pulse rounded-2xl bg-[#EEF2EF]" />
          </div>
        }
      >
        <SuspiciousResults />
      </Suspense>
    </>
  );
}
