import Link from "next/link";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";

import {
  ageInHours,
  formatRwf,
  listingReference,
  loadDuplicateCandidates,
  loadFirstListingImages,
  moderationStatusLabel,
  moderationStatusTone,
  moderatorPermissions,
  type ModerationQueueItem,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { ListingQuickActions } from "../moderator-actions";
import { Badge, EmptyState, PageHeader } from "../ui";

export const metadata = { title: "Duplicate detection" };

function CandidateCard({
  listing,
  image,
  relatedListingId,
  canReject,
}: {
  listing: ModerationQueueItem;
  image?: string;
  relatedListingId: string;
  canReject: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#E5EAE7] bg-white p-3">
      <div className="flex gap-2">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt=""
            className="h-20 w-20 shrink-0 rounded-lg border border-[#E5EAE7] object-cover"
          />
        ) : (
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-lg border border-dashed border-[#D9E2DD] bg-[#F7F8F7] text-xs font-bold text-[#9AA5A0]">
            No photo
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={moderationStatusTone(listing.status)}>
              {moderationStatusLabel(listing.status)}
            </Badge>
            {listing.openReports > 0 && (
              <Badge tone="amber">{listing.openReports} report(s)</Badge>
            )}
          </div>
          <Link
            href={`/moderator/listings/${listing.id}`}
            className="mt-1 block truncate text-xs font-black text-[#26332F] hover:text-[#087E73]"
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
          <p className="mt-0.5 text-xs text-[#78847F]">
            <span className="font-bold text-[#26332F]">
              {formatRwf(listing.rentRwf)}
            </span>{" "}
            <AccommodationBadge mode={listing.accommodationMode} /> · {listing.landlordName} · {listing.landlordPhone}
          </p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <ListingQuickActions
          listingId={listing.id}
          status={listing.status}
          relatedListingId={relatedListingId}
          mode="duplicate"
          canReject={canReject}
        />
        <Link
          href={`/moderator/listings/${listing.id}`}
          className="inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]"
        >
          Open
        </Link>
      </div>
    </div>
  );
}

async function DuplicateResults() {
  const session = await getStaffSession();
  if (!session) return null;
  const [pairs, permissions] = await Promise.all([
    loadDuplicateCandidates(session),
    Promise.resolve(moderatorPermissions(session)),
  ]);
  const ids = new Set<string>();
  for (const pair of pairs) {
    ids.add(pair.left.id);
    ids.add(pair.right.id);
  }
  const images = await loadFirstListingImages([...ids]);

  return (
    <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-xs font-bold text-amber-900">
          Similarity is a review signal, not an automatic rejection.
        </p>
        <p className="mt-1 text-xs leading-5 text-amber-800">
          Matches use landlord phone, location, title and rent because no image
          fingerprint model is connected yet. Check both listings and any renter
          reports before marking one as a duplicate.
        </p>
      </div>

      {pairs.length === 0 ? (
        <EmptyState
          title="No possible duplicates found"
          description="No active listings in your scope currently share a landlord phone, location, title and rent pattern."
          actionHref="/moderator/queue"
          actionLabel="Open review queue"
        />
      ) : (
        <div className="space-y-4">
          {pairs.map((pair) => (
            <article
              key={pair.id}
              className="rounded-2xl border border-[#E5EAE7] bg-[#F7F8F7] p-3 shadow-[0_1px_2px_rgba(38,51,47,0.04)] sm:p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                    Match score {pair.score}% · rent difference{" "}
                    {formatRwf(pair.rentDifference)}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#26332F]">
                    {pair.reasons.join(" · ")}
                  </p>
                  <p className="text-xs text-[#78847F]">
                    Oldest listing {ageInHours(pair.left.createdAt)}h since
                    submission
                  </p>
                </div>
                <Badge tone={pair.score >= 70 ? "coral" : "amber"}>
                  {pair.score >= 70 ? "Strong match" : "Possible match"}
                </Badge>
              </div>

              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <CandidateCard
                  listing={pair.left}
                  image={images.get(pair.left.id)}
                  relatedListingId={pair.right.id}
                  canReject={permissions.canReject}
                />
                <CandidateCard
                  listing={pair.right}
                  image={images.get(pair.right.id)}
                  relatedListingId={pair.left.id}
                  canReject={permissions.canReject}
                />
              </div>
              <p className="mt-2 text-xs text-[#9AA5A0]">
                {listingReference(pair.left.id)} compared with{" "}
                {listingReference(pair.right.id)}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ModeratorDuplicatesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Quality control"
        title="Duplicate detection"
        description="Compare listings that may describe the same property. Confirm a duplicate only when the evidence is clear."
        actions={
          <Link
            href="/moderator/queue"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Review queue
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
        <DuplicateResults />
      </Suspense>
    </>
  );
}
