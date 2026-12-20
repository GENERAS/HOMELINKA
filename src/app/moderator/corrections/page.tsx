import Link from "next/link";
import { Suspense } from "react";

import {
  ageInHours,
  loadFirstListingImages,
  loadModerationQueue,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { ListingCollection } from "../listing-collection";

export const metadata = { title: "Listings needing correction" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function CorrectionListings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getStaffSession();
  if (!session) return null;
  const params = await searchParams;
  const search = first(params.q)?.trim() ?? "";
  const items = await loadModerationQueue(session, {
    statuses: ["requires_correction"],
    search,
    limit: 100,
  });
  const images = await loadFirstListingImages(items.map((item) => item.id));

  return (
    <ListingCollection
      eyebrow="Landlord follow-up"
      title="Needs correction"
      description="Listings hidden from renters until the landlord fixes the issue. Keep the correction note specific so the next submission can be reviewed quickly."
      items={items}
      images={images}
      searchAction="/moderator/corrections"
      search={search}
      headerActions={
        <Link
          href="/moderator/queue"
          className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
        >
          Review queue
        </Link>
      }
      emptyTitle="No listings need correction"
      emptyDescription="Landlords have no outstanding correction requests in your moderation scope."
      emptyHref="/moderator/queue"
      emptyLabel="Open review queue"
      noteLabel="Correction requested"
      renderMeta={(listing) =>
        `Waiting ${ageInHours(listing.createdAt)}h since submission`
      }
    />
  );
}

export default function ModeratorCorrectionsPage({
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
      <CorrectionListings searchParams={searchParams} />
    </Suspense>
  );
}
