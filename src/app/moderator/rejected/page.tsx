import Link from "next/link";
import { Suspense } from "react";

import {
  ageInHours,
  loadFirstListingImages,
  loadModerationQueue,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { ListingCollection } from "../listing-collection";

export const metadata = { title: "Rejected listings" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function RejectedListings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getStaffSession();
  if (!session) return null;
  const params = await searchParams;
  const search = first(params.q)?.trim() ?? "";
  const items = await loadModerationQueue(session, {
    statuses: ["rejected"],
    search,
    limit: 100,
  });
  const images = await loadFirstListingImages(items.map((item) => item.id));

  return (
    <ListingCollection
      eyebrow="Decision archive"
      title="Rejected listings"
      description="Listings that did not meet HomeLinka property policy. Reopen a review when the landlord appeals or supplies new evidence."
      items={items}
      images={images}
      searchAction="/moderator/rejected"
      search={search}
      headerActions={
        <Link
          href="/moderator/history"
          className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
        >
          Decision history
        </Link>
      }
      emptyTitle="No rejected listings"
      emptyDescription="Rejected listings in your moderation scope will appear here with the reason recorded."
      emptyHref="/moderator/queue"
      emptyLabel="Open review queue"
      noteLabel="Rejection reason"
      renderMeta={(listing) =>
        `Rejected after ${ageInHours(listing.createdAt)}h from submission`
      }
    />
  );
}

export default function ModeratorRejectedPage({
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
      <RejectedListings searchParams={searchParams} />
    </Suspense>
  );
}
