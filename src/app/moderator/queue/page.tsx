import { inArray } from "drizzle-orm";
import Link from "next/link";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { db } from "@/db";
import { listingMedia } from "@/db/schema";
import {
  ageInHours,
  formatRwf,
  listingReference,
  loadModerationQueue,
  moderationStatusLabel,
  moderationStatusTone,
  moderatorPermissions,
  type QueueFilters,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { QueueClaimButton } from "../moderator-actions";
import {
  Badge,
  EmptyState,
  FilterLink,
  PageHeader,
  inputClass,
} from "../ui";

export const metadata = { title: "Moderator review queue" };

const TABS = [
  { key: "open", label: "Open", href: "/moderator/queue" },
  { key: "pending", label: "Pending", href: "/moderator/queue?status=pending" },
  {
    key: "under_review",
    label: "Under review",
    href: "/moderator/queue?status=under_review",
  },
  {
    key: "requires_correction",
    label: "Needs correction",
    href: "/moderator/queue?status=requires_correction",
  },
  {
    key: "flagged",
    label: "Flagged",
    href: "/moderator/queue?flagged=1",
  },
  {
    key: "assigned",
    label: "Assigned to me",
    href: "/moderator/queue?assigned=me",
  },
];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ModeratorQueuePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getStaffSession();
  if (!session) return null;

  const params = await searchParams;
  const status = first(params.status);
  const search = first(params.q)?.trim() ?? "";
  const flagged = first(params.flagged) === "1";
  const assigned = first(params.assigned);
  const permissions = moderatorPermissions(session);

  const filters: QueueFilters = {
    status: flagged ? undefined : (status ?? "open"),
    search,
    flagged,
    assignedTo: assigned === "me" ? "me" : undefined,
    limit: 80,
  };

  const queue = await loadModerationQueue(session, filters);
  const ids = queue.map((item) => item.id);
  const media = ids.length
    ? await db
        .select({
          listingId: listingMedia.listingId,
          secureUrl: listingMedia.secureUrl,
          sortOrder: listingMedia.sortOrder,
        })
        .from(listingMedia)
        .where(inArray(listingMedia.listingId, ids))
        .orderBy(listingMedia.sortOrder)
    : [];
  const firstImage = new Map<string, string>();
  for (const photo of media) {
    if (!firstImage.has(photo.listingId)) {
      firstImage.set(photo.listingId, photo.secureUrl);
    }
  }

  const activeTab = flagged
    ? "flagged"
    : assigned === "me" && !status
      ? "assigned"
      : (status ?? "open");

  return (
    <>
      <PageHeader
        eyebrow="Property moderation"
        title="Review queue"
        description="Listings that need a decision, ordered oldest first. Claim a case to show your team that you are reviewing it."
        actions={
          <Link
            href="/moderator/reports"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Reported listings
          </Link>
        }
      />

      <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <FilterLink
              key={tab.key}
              href={tab.href}
              active={activeTab === tab.key}
            >
              {tab.label}
            </FilterLink>
          ))}
        </div>

        <form
          action="/moderator/queue"
          method="get"
          className="flex flex-col gap-2 rounded-2xl border border-[#E5EAE7] bg-white p-3 sm:flex-row"
        >
          {status && <input type="hidden" name="status" value={status} />}
          {flagged && <input type="hidden" name="flagged" value="1" />}
          {assigned && <input type="hidden" name="assigned" value={assigned} />}
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Search title, area, landlord name or phone"
            className={inputClass + " flex-1"}
          />
          <button
            type="submit"
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
          >
            Search
          </button>
          {search && (
            <Link
              href={
                flagged
                  ? "/moderator/queue?flagged=1"
                  : `/moderator/queue${status ? `?status=${status}` : ""}`
              }
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#D9E2DD] px-4 text-xs font-bold text-[#5C6964]"
            >
              Clear
            </Link>
          )}
        </form>

        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#78847F]">
            {queue.length} listing{queue.length === 1 ? "" : "s"} in this view
          </p>
        </div>

        {queue.length === 0 ? (
          <EmptyState
            title="Nothing to review here"
            description="Try another filter, clear the search, or check the reported listings queue."
            actionHref="/moderator/reports"
            actionLabel="Open reported listings"
          />
        ) : (
          <div className="space-y-3">
            {queue.map((listing) => {
              const assignedToMe = session.isBootstrap
                ? listing.moderationCase?.status === "under_review" &&
                  !listing.moderationCase?.assignedStaffId
                : listing.moderationCase?.assignedStaffId === session.staffId;
              const image = firstImage.get(listing.id);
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
                        className="h-24 w-28 shrink-0 rounded-xl border border-[#E5EAE7] object-cover sm:h-28 sm:w-36"
                      />
                    ) : (
                      <div className="grid h-24 w-28 shrink-0 place-items-center rounded-xl border border-dashed border-[#D9E2DD] bg-[#F7F8F7] text-xs font-bold text-[#9AA5A0] sm:h-28 sm:w-36">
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
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={moderationStatusTone(listing.status)}>
                            {moderationStatusLabel(listing.status)}
                          </Badge>
                          {listing.flagged && <Badge tone="coral">Flagged</Badge>}
                          {listing.openReports > 0 && (
                            <Badge tone="amber">
                              {listing.openReports} report
                              {listing.openReports === 1 ? "" : "s"}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#78847F]">
                        <span className="font-bold text-[#26332F]">
                          {formatRwf(listing.rentRwf)}
                        </span>
                        <AccommodationBadge mode={listing.accommodationMode} />
                        <span>{listing.mediaCount} photo(s)</span>
                        <span>{listing.landlordName}</span>
                        <span>{listing.propertyType.replaceAll("_", " ")}</span>
                      </div>

                      {listing.moderationCase?.assignedName && (
                        <p className="mt-1 text-xs text-[#78847F]">
                          Assigned to {listing.moderationCase.assignedName}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Link
                          href={`/moderator/listings/${listing.id}`}
                          className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
                        >
                          {permissions.canApprove ? "Review listing" : "View details"}
                        </Link>
                        <QueueClaimButton
                          listingId={listing.id}
                          assignedToMe={Boolean(assignedToMe)}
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
    </>
  );
}
