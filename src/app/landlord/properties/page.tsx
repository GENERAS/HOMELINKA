import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
} from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { db } from "@/db";
import { listingMedia, listings } from "@/db/schema";
import { getAccessibleListings } from "@/lib/landlord-auth";
import {
  LANDLORD_STATUS_FILTERS,
  LANDLORD_STATUS_LABELS,
  isPubliclyVisible,
  landlordStatusLabel,
  listingCompleteness,
  listingReference,
  listingReferencePrefix,
} from "@/lib/landlord";
import { PROPERTY_TYPES, propertyTypeLabel } from "@/lib/listings";
import { optimizedCloudinaryUrl } from "@/lib/property-details";
import { displayPrice } from "@/lib/short-stay";
import { getSeekerPhone } from "@/lib/seeker-session";

import {
  Badge,
  Empty,
  formatDate,
  formatRwf,
  statusTone,
} from "@/components/landlord/ui";

import { LandlordListingActions } from "../landlord-listing-actions";
import { BulkSelection } from "./bulk-selection";

const PAGE_SIZE = 12;
const TYPE_VALUES = new Set<string>(PROPERTY_TYPES.map((type) => type.value));
const QUICK_STATUSES = [
  "available",
  "pending",
  "requires_correction",
  "rented",
  "expired",
] as const;

const primaryLink =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62]";

async function MyProperties({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    type?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");

  const { context, listingIds } = await getAccessibleListings(phone);
  if (!context) redirect("/landlord/onboarding");
  const isLandlord =
    context.roles.includes("landlord") ||
    context.roles.includes("representative") ||
    context.memberships.length > 0;
  if (!isLandlord) redirect("/landlord/onboarding");

  const params = await searchParams;
  const status =
    params.status && LANDLORD_STATUS_LABELS[params.status]
      ? params.status
      : undefined;
  const type =
    params.type && TYPE_VALUES.has(params.type) ? params.type : undefined;
  const q = String(params.q ?? "").trim().slice(0, 80);
  const referencePrefix = listingReferencePrefix(q);
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const baseCondition =
    listingIds.length > 0 ? inArray(listings.id, listingIds) : undefined;
  const filterCondition = and(
    baseCondition,
    status ? eq(listings.status, status as never) : undefined,
    type ? eq(listings.propertyType, type) : undefined,
    q
      ? or(
          ilike(listings.title, `%${q}%`),
          ilike(listings.neighborhood, `%${q}%`),
          ilike(listings.districtName, `%${q}%`),
          referencePrefix
            ? sql`${listings.id}::text like ${`${referencePrefix}%`}`
            : undefined,
        )
      : undefined,
  );

  const [rows, totalRows, statusRows] = await Promise.all([
    listingIds.length > 0
      ? db
          .select({
            id: listings.id,
            title: listings.title,
            neighborhood: listings.neighborhood,
            districtName: listings.districtName,
            propertyType: listings.propertyType,
            status: listings.status,
            rentRwf: listings.rentRwf,
            accommodationMode: listings.accommodationMode,
            nightlyRateRwf: listings.nightlyRateRwf,
            weeklyRateRwf: listings.weeklyRateRwf,
            viewCount: listings.viewCount,
            expiresAt: listings.expiresAt,
            moderationNote: listings.moderationNote,
            publicDescription: listings.publicDescription,
            identityVerifiedAt: listings.identityVerifiedAt,
            propertyVerifiedAt: listings.propertyVerifiedAt,
            flagged: listings.flagged,
            flagReason: listings.flagReason,
          })
          .from(listings)
          .where(filterCondition)
          .orderBy(desc(listings.createdAt))
          .limit(PAGE_SIZE)
          .offset(offset)
      : [],
    listingIds.length > 0
      ? db.select({ n: count() }).from(listings).where(filterCondition)
      : [{ n: 0 }],
    listingIds.length > 0
      ? db
          .select({ status: listings.status, n: count() })
          .from(listings)
          .where(baseCondition)
          .groupBy(listings.status)
      : [],
  ]);

  const coverRows =
    rows.length > 0
      ? await db
          .select({
            listingId: listingMedia.listingId,
            secureUrl: listingMedia.secureUrl,
          })
          .from(listingMedia)
          .where(
            inArray(
              listingMedia.listingId,
              rows.map((row) => row.id),
            ),
          )
          .orderBy(listingMedia.sortOrder)
      : [];
  const covers = new Map<string, string>();
  const photoCounts = new Map<string, number>();
  for (const cover of coverRows) {
    if (!covers.has(cover.listingId)) {
      covers.set(cover.listingId, optimizedCloudinaryUrl(cover.secureUrl, { width: 480 }));
    }
    photoCounts.set(cover.listingId, (photoCounts.get(cover.listingId) ?? 0) + 1);
  }

  const counts = new Map(statusRows.map((row) => [row.status, Number(row.n)]));
  const total = statusRows.reduce((sum, row) => sum + Number(row.n), 0);
  const totalFiltered = Number(totalRows[0]?.n ?? 0);
  const pages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const available = counts.get("available") ?? 0;
  const needsAttention =
    (counts.get("requires_correction") ?? 0) +
    (counts.get("rejected") ?? 0) +
    (counts.get("confirmation_required") ?? 0) +
    (counts.get("expired") ?? 0);

  const filterQuery = (next: {
    status?: string;
    type?: string;
    q?: string;
  }) => {
    const search = new URLSearchParams();
    if (next.q) search.set("q", next.q);
    if (next.status) search.set("status", next.status);
    if (next.type) search.set("type", next.type);
    const suffix = search.toString();
    return suffix ? `/landlord/properties?${suffix}` : "/landlord/properties";
  };

  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">
            Properties
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
            My properties
          </h1>
          <p className="mt-0.5 text-xs text-[#78847F]">
            {total} {total === 1 ? "property" : "properties"} · {available}{" "}
            published
            {needsAttention > 0 ? ` · ${needsAttention} need attention` : ""}
          </p>
        </div>
        <Link href="/landlord/properties/new" className={primaryLink}>
          Add property
        </Link>
      </div>

      <div className="rounded-xl border border-[#E5EAE7] bg-white p-3 shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
        <form
          method="get"
          className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
        >
          <input
            name="q"
            defaultValue={q}
            placeholder="Search title, area, district or HL- reference"
            className="min-h-10 w-full rounded-lg border border-[#D7DEDA] px-3 text-sm outline-none focus:border-[#087E73]"
          />
          <select
            name="status"
            defaultValue={status ?? ""}
            className="min-h-10 rounded-lg border border-[#D7DEDA] px-3 text-sm"
          >
            <option value="">All statuses</option>
            {LANDLORD_STATUS_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            name="type"
            defaultValue={type ?? ""}
            className="min-h-10 rounded-lg border border-[#D7DEDA] px-3 text-sm"
          >
            <option value="">All types</option>
            {PROPERTY_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="min-h-10 rounded-lg bg-[#26332F] px-4 text-sm font-bold text-white"
          >
            Filter
          </button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Link
            href={filterQuery({ q })}
            className={
              "rounded-full border px-2.5 py-1 text-xs font-semibold " +
              (!status
                ? "border-[#087E73] bg-[#E8F5F2] text-[#05584F]"
                : "border-[#E5EAE7] text-[#78847F] hover:bg-[#F7F8F7]")
            }
          >
            All {total}
          </Link>
          {QUICK_STATUSES.map((value) => {
            const n = counts.get(value) ?? 0;
            if (n === 0) return null;
            return (
              <Link
                key={value}
                href={filterQuery({ q, type, status: value })}
                className={
                  "rounded-full border px-2.5 py-1 text-xs font-semibold " +
                  (status === value
                    ? "border-[#087E73] bg-[#E8F5F2] text-[#05584F]"
                    : "border-[#E5EAE7] text-[#78847F] hover:bg-[#F7F8F7]")
                }
              >
                {landlordStatusLabel(value)} {n}
              </Link>
            );
          })}
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty
          text={
            total === 0
              ? "You have not added a property yet."
              : "No properties match this view."
          }
          action={
            total === 0 ? (
              <Link href="/landlord/properties/new" className={primaryLink}>
                Add property
              </Link>
            ) : (
              <Link
                href="/landlord/properties"
                className="text-xs font-bold text-[#087E73]"
              >
                Clear filters
              </Link>
            )
          }
        />
      ) : (
        <BulkSelection>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((listing) => {
              const cover = covers.get(listing.id);
              const publicReady = isPubliclyVisible(listing.status);
              const completeness = listingCompleteness({
                photoCount: photoCounts.get(listing.id) ?? 0,
                publicDescription: listing.publicDescription,
                rentRwf: listing.rentRwf,
                neighborhood: listing.neighborhood,
                propertyType: listing.propertyType,
                identityVerifiedAt: listing.identityVerifiedAt,
                propertyVerifiedAt: listing.propertyVerifiedAt,
              });
              return (
              <article
                key={listing.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]"
              >
                <div className="relative aspect-[16/10] bg-[#EEF2EF]">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#9AA5A0]">
                      No photo yet
                    </div>
                  )}
                  <span className="absolute left-2 top-2">
                    <Badge
                      label={landlordStatusLabel(listing.status)}
                      tone={statusTone(listing.status)}
                    />
                  </span>
                  <label className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full border border-white/80 bg-white/95 shadow-sm">
                    <input
                      type="checkbox"
                      name="bulk-listing"
                      value={listing.id}
                      data-bulk-listing={listing.id}
                      aria-label={`Select ${listing.title}`}
                      className="h-4 w-4 accent-[#087E73]"
                    />
                  </label>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <p className="text-xs font-bold tracking-[0.12em] text-[#9AA5A0]">
                    {listingReference(listing.id)}
                  </p>
                  <Link
                    href={`/landlord/properties/${listing.id}`}
                    className="line-clamp-2 text-sm font-black text-[#26332F] hover:text-[#05584F]"
                  >
                    {listing.title}
                  </Link>
                  <p className="truncate text-xs text-[#78847F]">
                    {propertyTypeLabel(listing.propertyType)} ·{" "}
                    {listing.neighborhood}
                    {listing.districtName ? `, ${listing.districtName}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-bold text-[#05584F]">
                      {formatRwf(displayPrice(listing, listing.accommodationMode === "short_stay" ? "short_stay" : "long_term").amount)}
                      <span className="text-xs font-normal text-[#78847F]">
                        {" "}/ {displayPrice(listing, listing.accommodationMode === "short_stay" ? "short_stay" : "long_term").unit}
                      </span>
                    </p>
                    <AccommodationBadge mode={listing.accommodationMode} />
                  </div>
                  <p className="text-xs text-[#9AA5A0]">
                    {listing.viewCount.toLocaleString("en-US")} views
                    {listing.expiresAt
                      ? ` · expires ${formatDate(listing.expiresAt)}`
                      : ""}
                  </p>
                  {listing.moderationNote && (
                    <p className="rounded-md bg-red-50 px-2 py-1.5 text-xs text-red-700">
                      {listing.moderationNote}
                    </p>
                  )}
                  {listing.flagged && !listing.moderationNote && (
                    <p className="rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-800">
                      Possible duplicate of another listing. Review the details
                      before resubmitting.
                    </p>
                  )}
                  <p className="text-xs text-[#9AA5A0]">
                    Phone verified
                    {listing.identityVerifiedAt ? " · ID checked" : ""}
                    {listing.propertyVerifiedAt
                      ? " · Property checked"
                      : " · Property not checked"}
                  </p>
                  <div className="mt-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#78847F]">
                      <span>Listing completeness</span>
                      <span>{completeness.score}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EEF2EF]">
                      <div
                        className="h-full rounded-full bg-[#087E73]"
                        style={{ width: `${completeness.score}%` }}
                      />
                    </div>
                    {completeness.score < 100 && (
                      <p className="mt-1 text-xs text-[#9AA5A0]">
                        Missing {completeness.missing.slice(0, 2).join(", ")}
                      </p>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                    <Link
                      href={`/landlord/properties/${listing.id}/edit`}
                      className="inline-flex min-h-8 items-center rounded-lg border border-[#D7DEDA] px-2.5 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F7]"
                    >
                      Edit
                    </Link>
                    {publicReady && (
                      <Link
                        href={`/listings/${listing.id}`}
                        target="_blank"
                        className="inline-flex min-h-8 items-center rounded-lg border border-[#D7DEDA] px-2.5 text-xs font-semibold text-[#26332F] hover:bg-[#F7F8F7]"
                      >
                        Preview
                      </Link>
                    )}
                  </div>
                  <LandlordListingActions
                    listingId={listing.id}
                    status={listing.status}
                  />
                </div>
              </article>
            );
          })}
          </div>
        </BulkSelection>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-between text-sm">
          <Link
            aria-disabled={page <= 1}
            href={{
              pathname: "/landlord/properties",
              query: { q, status, type, page: Math.max(1, page - 1) },
            }}
            className={`min-h-10 rounded-lg border border-[#D7DEDA] bg-white px-4 py-2 font-semibold ${
              page <= 1 ? "pointer-events-none opacity-40" : ""
            }`}
          >
            Previous
          </Link>
          <span className="text-xs text-[#78847F]">
            Page {page} of {pages}
          </span>
          <Link
            aria-disabled={page >= pages}
            href={{
              pathname: "/landlord/properties",
              query: { q, status, type, page: Math.min(pages, page + 1) },
            }}
            className={`min-h-10 rounded-lg border border-[#D7DEDA] bg-white px-4 py-2 font-semibold ${
              page >= pages ? "pointer-events-none opacity-40" : ""
            }`}
          >
            Next
          </Link>
        </nav>
      )}
    </main>
  );
}

export default function MyPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    type?: string;
    q?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-52 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-16 animate-pulse rounded-xl bg-[#E5EAE7]" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-64 animate-pulse rounded-xl bg-[#E5EAE7]"
              />
            ))}
          </div>
        </main>
      }
    >
      <MyProperties searchParams={searchParams} />
    </Suspense>
  );
}
