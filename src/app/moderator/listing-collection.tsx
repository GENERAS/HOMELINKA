import Link from "next/link";
import type { ReactNode } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";

import {
  ageInHours,
  formatRelative,
  formatRwf,
  listingReference,
  moderationStatusLabel,
  moderationStatusTone,
  type ModerationQueueItem,
} from "@/lib/moderator";

import { Badge, EmptyState, PageHeader, inputClass } from "./ui";

export function ListingCollection({
  eyebrow,
  title,
  description,
  items,
  images,
  headerActions,
  emptyTitle,
  emptyDescription,
  emptyHref,
  emptyLabel,
  searchAction,
  search,
  noteLabel = "Moderation note",
  renderMeta,
  renderExtra,
}: {
  eyebrow: string;
  title: string;
  description: string;
  items: ModerationQueueItem[];
  images: Map<string, string>;
  headerActions?: ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  emptyHref: string;
  emptyLabel: string;
  searchAction?: string;
  search?: string;
  noteLabel?: string;
  renderMeta?: (listing: ModerationQueueItem) => string;
  renderExtra?: (listing: ModerationQueueItem) => ReactNode;
}) {
  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={headerActions}
      />

      <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        {searchAction && (
          <form
            action={searchAction}
            method="get"
            className="flex flex-col gap-2 rounded-2xl border border-[#E5EAE7] bg-white p-3 sm:flex-row"
          >
            <input
              type="search"
              name="q"
              defaultValue={search ?? ""}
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
                href={searchAction}
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#D9E2DD] px-4 text-xs font-bold text-[#5C6964]"
              >
                Clear
              </Link>
            )}
          </form>
        )}

        <p className="text-xs font-bold text-[#78847F]">
          {items.length} listing{items.length === 1 ? "" : "s"} in this view
        </p>

        {items.length === 0 ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            actionHref={emptyHref}
            actionLabel={emptyLabel}
          />
        ) : (
          <div className="space-y-3">
            {items.map((listing) => {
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
                            {renderMeta
                              ? renderMeta(listing)
                              : `${ageInHours(listing.createdAt)}h old`}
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
                        <span>
                          {listing.mediaCount} photo
                          {listing.mediaCount === 1 ? "" : "s"}
                        </span>
                        <span>{listing.landlordName}</span>
                        <span>{listing.propertyType.replaceAll("_", " ")}</span>
                      </div>

                      {listing.moderationNote && (
                        <p className="mt-2 rounded-lg border border-[#E5EAE7] bg-[#F7F8F7] px-2 py-1.5 text-xs leading-5 text-[#5C6964]">
                          <span className="font-bold text-[#26332F]">
                            {noteLabel}:{" "}
                          </span>
                          {listing.moderationNote}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Link
                          href={`/moderator/listings/${listing.id}`}
                          className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
                        >
                          Open listing
                        </Link>
                        {renderExtra?.(listing)}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {items.length > 0 && (
          <p className="text-xs text-[#9AA5A0]">
            Showing up to 100 listings. Use search to narrow the view. Last
            refreshed {formatRelative(new Date())}.
          </p>
        )}
      </div>
    </>
  );
}
