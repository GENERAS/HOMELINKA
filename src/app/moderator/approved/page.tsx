import Link from "next/link";
import { Suspense } from "react";

import {
  formatDate,
  loadFirstListingImages,
  loadModerationQueue,
  moderatorPermissions,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { ListingQuickActions } from "../moderator-actions";
import { ListingCollection } from "../listing-collection";

export const metadata = { title: "Approved listings" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function ApprovedListings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getStaffSession();
  if (!session) return null;
  const params = await searchParams;
  const search = first(params.q)?.trim() ?? "";
  const permissions = moderatorPermissions(session);
  const items = await loadModerationQueue(session, {
    statuses: ["available", "approved"],
    search,
    limit: 100,
  });
  const images = await loadFirstListingImages(items.map((item) => item.id));

  return (
    <ListingCollection
      eyebrow="Published inventory"
      title="Approved listings"
      description="Listings that passed review and are visible in the marketplace. Reopen a review if a published listing is reported, edited or needs a fresh check."
      items={items}
      images={images}
      searchAction="/moderator/approved"
      search={search}
      headerActions={
        <Link
          href="/moderator/queue"
          className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
        >
          Review queue
        </Link>
      }
      emptyTitle="No approved listings in this view"
      emptyDescription="Approved listings in your moderation scope will appear here. Try clearing the search."
      emptyHref="/moderator/queue"
      emptyLabel="Open review queue"
      noteLabel="Approval note"
      renderMeta={(listing) =>
        `Published ${formatDate(listing.lastVerifiedAt ?? listing.createdAt)}`
      }
      renderExtra={(listing) => (
        <ListingQuickActions
          listingId={listing.id}
          status={listing.status}
          mode="approved"
          canReject={permissions.canReject}
        />
      )}
    />
  );
}

export default function ModeratorApprovedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <div className="h-40 animate-pulse rounded-2xl bg-[#EEF2EF]" />
        </div>
      }
    >
      <ApprovedListings searchParams={searchParams} />
    </Suspense>
  );
}
