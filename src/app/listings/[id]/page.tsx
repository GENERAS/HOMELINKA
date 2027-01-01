import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { ListingGallery } from "@/components/listing-gallery";
import { SaveButton } from "@/components/save-button";
import { ShareButtons } from "@/components/share-buttons";
import { ViewTracker } from "@/components/view-tracker";
import { db } from "@/db";
import { listingMedia, listings } from "@/db/schema";
import { UNLOCK_PRICE_RWF } from "@/lib/constants";
import { amenityLabel } from "@/lib/listings";
import { getBrowsingMode } from "@/lib/market";
import {
  ADVERTISER_RELATIONSHIPS,
  PAYMENT_FREQUENCIES,
  PROPERTY_SUBTYPES,
  labelFor,
} from "@/lib/property-details";
import { getNearbyListings } from "@/lib/recommendations";
import {
  displayPrice,
  isLongTermMode,
  isShortStayMode,
  shortStayAmenityLabel,
  shortStayLabel,
  type BrowsingMode,
} from "@/lib/short-stay";

import { TrackActivityButton } from "./track-activity";
import { UnlockPanel } from "./unlock-panel";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function freshness(date: Date | string | null): string {
  if (!date) return "Availability not yet confirmed";
  const mins = Math.max(
    0,
    Math.round((Date.now() - new Date(date).getTime()) / 60_000),
  );
  if (mins < 1) return "Confirmed just now";
  if (mins < 60) return `Confirmed ${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `Confirmed ${hours}h ago`;
  return `Confirmed ${Math.round(hours / 24)}d ago`;
}

function formatRwf(amount: number): string {
  return `${amount.toLocaleString("en-US")} RWF`;
}

function typeLabel(value: string): string {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!UUID_RE.test(id)) return {};

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, id),
    columns: {
      title: true,
      rentRwf: true,
      nightlyRateRwf: true,
      accommodationMode: true,
      sectorName: true,
      districtName: true,
      provinceName: true,
      publicDescription: true,
      status: true,
    },
    with: {
      media: {
        orderBy: [asc(listingMedia.sortOrder)],
        columns: { secureUrl: true },
        limit: 1,
      },
    },
  });
  if (!listing || listing.status !== "available") return {};

  const place = [listing.sectorName, listing.districtName, listing.provinceName]
    .filter(Boolean)
    .join(", ");
  const shortStayOnly = listing.accommodationMode === "short_stay";
  const price = shortStayOnly
    ? { amount: listing.nightlyRateRwf ?? listing.rentRwf, unit: "night" }
    : { amount: listing.rentRwf, unit: "month" };
  const title = `${listing.title} — ${formatRwf(price.amount)}/${price.unit}`;
  const description =
    listing.publicDescription?.slice(0, 150) ||
    `${shortStayOnly ? "Short stay" : "Room for rent"} in ${place}, Rwanda. Contact the landlord directly with no broker fee.`;
  const image = listing.media[0]?.secureUrl;

  return {
    title,
    description,
    alternates: { canonical: `/listings/${id}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `/listings/${id}`,
      images: image
        ? [{ url: image, width: 1200, height: 900, alt: listing.title }]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : [],
    },
  };
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, id),
    columns: {
      landlordPhone: false,
      hiddenDirections: false,
    },
    with: {
      media: {
        orderBy: [asc(listingMedia.sortOrder)],
        columns: { id: true, secureUrl: true },
      },
    },
  });

  if (!listing || listing.status !== "available") notFound();

  const browsingMode = await getBrowsingMode();
  const viewMode: BrowsingMode =
    isShortStayMode(listing.accommodationMode) &&
    (browsingMode === "short_stay" || !isLongTermMode(listing.accommodationMode))
      ? "short_stay"
      : "long_term";
  const price = displayPrice(listing, viewMode);
  const shortStay = viewMode === "short_stay";

  const locationParts = [
    listing.villageName,
    listing.cellName,
    listing.sectorName,
    listing.districtName,
    listing.provinceName,
  ].filter((part): part is string => Boolean(part));
  const locationLabel = locationParts.length
    ? locationParts.join(", ")
    : listing.neighborhood;
  const nearby = await getNearbyListings({
    id: listing.id,
    provinceCode: listing.provinceCode,
    districtCode: listing.districtCode,
    sectorCode: listing.sectorCode,
    cellCode: listing.cellCode,
    villageCode: listing.villageCode,
    rentRwf: price.amount,
  }, 4, viewMode);

  const specs: [string, string][] = [
    ["Location", locationLabel],
    ["Type", typeLabel(listing.propertyType)],
    ["Accommodation", listing.isShared ? "Shared" : "Private"],
    ["Furnished", listing.furnished ? "Yes" : "No"],
    [
      "Walk to tarmac",
      listing.walkToRoadMins != null ? `${listing.walkToRoadMins} min` : "—",
    ],
  ];
  if (listing.propertySubtype) {
    specs.push([
      "Subtype",
      labelFor(PROPERTY_SUBTYPES, listing.propertySubtype) ?? listing.propertySubtype,
    ]);
  }
  if (listing.rooms != null) specs.push(["Rooms", String(listing.rooms)]);
  if (listing.paymentFrequency && listing.paymentFrequency !== "monthly") {
    specs.push([
      "Payment frequency",
      labelFor(PAYMENT_FREQUENCIES, listing.paymentFrequency) ?? listing.paymentFrequency,
    ]);
  }
  if (listing.currency && listing.currency !== "RWF") {
    specs.push(["Currency", listing.currency]);
  }
  if (listing.advertiserRelationship) {
    specs.push([
      "Listed by",
      labelFor(ADVERTISER_RELATIONSHIPS, listing.advertiserRelationship) ??
        listing.advertiserRelationship,
    ]);
  }
  if (listing.commonArea) specs.push(["Common area", listing.commonArea]);
  if (listing.landmark) specs.push(["Landmark", listing.landmark]);
  if (listing.popularArea) specs.push(["Popular area", listing.popularArea]);
  specs.unshift(["Listing type", shortStayLabel(listing.accommodationMode)]);
  if (shortStay) {
    if (listing.maxGuests != null) specs.push(["Max guests", String(listing.maxGuests)]);
    if (listing.beds != null) specs.push(["Beds", String(listing.beds)]);
    if (listing.checkInTime) specs.push(["Check-in", listing.checkInTime]);
    if (listing.checkOutTime) specs.push(["Check-out", listing.checkOutTime]);
  }

  const amenities = [
    listing.hasWater || listing.waterType ? "water" : null,
    listing.hasElectricity || listing.electricityType ? "electricity" : null,
    listing.privateBathroom ? "private_bathroom" : null,
    listing.privateToilet ? "private_toilet" : null,
    listing.hasKitchen ? "kitchen" : null,
    listing.hasParking ? "parking" : null,
    listing.fencedCompound ? "fenced" : null,
    listing.furnished ? "furnished" : null,
    listing.tiledFloor ? "tiled" : null,
  ].filter((item): item is string => Boolean(item));

  const moveIn =
    listing.rentRwf * (listing.depositMonths + listing.advancePaymentMonths) +
    (listing.utilityCostRwf ?? 0) +
    (listing.otherChargesRwf ?? 0);

  const mapHref =
    listing.latitude != null && listing.longitude != null
      ? (() => {
          const lat = listing.latitude.toFixed(3);
          const lng = listing.longitude.toFixed(3);
          return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
        })()
      : null;
  const mapEmbed =
    listing.latitude != null && listing.longitude != null
      ? (() => {
          const lat = listing.latitude.toFixed(3);
          const lng = listing.longitude.toFixed(3);
          const delta = 0.008;
          const bbox = [
            Number(lng) - delta,
            Number(lat) - delta,
            Number(lng) + delta,
            Number(lat) + delta,
          ].join(",");
          return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
        })()
      : null;

  const landlordFirstName = listing.landlordName.split(/\s+/)[0] ?? "Landlord";

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6 xl:px-8">
      <ViewTracker
        listing={{
          id: listing.id,
          title: listing.title,
          rentRwf: listing.rentRwf,
          nightlyRateRwf: listing.nightlyRateRwf,
          accommodationMode: listing.accommodationMode,
          area: locationLabel,
          image: listing.media[0]?.secureUrl,
          viewedAt: 0,
        }}
      />
      <Link
        href="/"
        className="mb-3 inline-flex min-h-11 items-center text-sm font-medium text-brand-600 "
      >
        ← Back to listings
      </Link>

      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] md:items-start">
        <div className="min-w-0 space-y-4">
          <div className="relative">
            <ListingGallery images={listing.media} title={listing.title} />
            <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-brand-600">
              {freshness(listing.lastVerifiedAt)}
            </span>
            <div className="absolute bottom-3 left-3">
              <AccommodationBadge mode={listing.accommodationMode} />
            </div>
          </div>

          <div className="flex flex-col gap-2 xs:flex-row xs:items-start xs:justify-between">
            <div className="min-w-0">
              <div className="mb-1"><AccommodationBadge mode={listing.accommodationMode} /></div>
              <h1 className="text-xl font-bold leading-tight text-ink ">
                {listing.title}
              </h1>
              <p className="text-sm text-muted">{locationLabel}</p>
            </div>
            <p className="whitespace-nowrap text-lg font-bold text-brand-600 xs:text-right ">
              {formatRwf(price.amount)}
              <span className="block text-xs font-normal text-muted">
                / {price.unit}
              </span>
              {price.weekly ? <span className="block text-xs font-medium text-brand-700">{formatRwf(price.weekly)} / week</span> : null}
            </p>
          </div>

          <div className="flex items-start justify-between gap-2">
            <SaveButton
              listing={{
                id: listing.id,
                title: listing.title,
                rentRwf: listing.rentRwf,
                nightlyRateRwf: listing.nightlyRateRwf,
                weeklyRateRwf: listing.weeklyRateRwf,
                accommodationMode: listing.accommodationMode,
                area: locationLabel,
                image: listing.media[0]?.secureUrl,
                depositMonths: listing.depositMonths,
                advancePaymentMonths: listing.advancePaymentMonths,
                propertyType: listing.propertyType,
                status: listing.status,
              }}
            />
            <TrackActivityButton listingId={listing.id} />
            <ShareButtons title={listing.title} />
          </div>

          {listing.publicDescription && (
            <p className="text-sm leading-relaxed text-secondary ">
              {listing.publicDescription}
            </p>
          )}
        </div>

        <aside className="space-y-3 md:sticky md:top-20 md:self-start">
          <div className="rounded-2xl border border-border bg-white p-3  ">
            <h2 className="text-sm font-bold text-ink ">
              Contact this {shortStay ? "host" : "landlord"}
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
              <span
                className={
                  listing.landlordVerifiedAt
                    ? "rounded-full bg-brand-50 px-2.5 py-1 text-brand-600  "
                    : "rounded-full bg-surface-muted px-2.5 py-1 text-muted "
                }
              >
                Phone {listing.landlordVerifiedAt ? "verified" : "not verified"}
              </span>
              <span
                className={
                  listing.identityVerifiedAt
                    ? "rounded-full bg-brand-50 px-2.5 py-1 text-brand-600  "
                    : "rounded-full bg-surface-muted px-2.5 py-1 text-muted "
                }
              >
                Identity{" "}
                {listing.identityVerifiedAt ? "checked" : "not checked"}
              </span>
              <span
                className={
                  listing.propertyVerifiedAt
                    ? "rounded-full bg-brand-50 px-2.5 py-1 text-brand-600  "
                    : "rounded-full bg-surface-muted px-2.5 py-1 text-muted "
                }
              >
                Property{" "}
                {listing.propertyVerifiedAt ? "checked" : "not checked"}
              </span>
            </div>
            <div className="mt-3">
              <UnlockPanel
                listingId={listing.id}
                title={listing.title}
                status={listing.status}
                landlordFirstName={landlordFirstName}
              />
            </div>
            <p className="mt-2 text-xs text-muted">
              The landlord phone and exact directions stay hidden until your
              unlock is complete.
            </p>
          </div>
        </aside>

        <div className="min-w-0 space-y-4 md:col-start-1 md:row-start-2">
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {specs.map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-border bg-white p-3  "
              >
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {label}
                </dt>
                <dd className="text-sm font-medium text-ink ">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {amenities.length > 0 && (
            <section className="rounded-xl border border-border bg-white p-3  ">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Amenities
              </h2>
              <ul className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                {amenities.map((amenity) => (
                  <li
                    key={amenity}
                    className="rounded-full bg-brand-50 px-2.5 py-1 font-medium text-brand-700  "
                  >
                    {amenityLabel(amenity)}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {shortStay && Array.isArray(listing.shortStayAmenities) && listing.shortStayAmenities.length > 0 && (
            <section className="rounded-xl border border-border bg-white p-3  ">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Short-stay amenities
              </h2>
              <ul className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                {listing.shortStayAmenities.map((amenity) => (
                  <li
                    key={amenity}
                    className="rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-800  "
                  >
                    {shortStayAmenityLabel(amenity)}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {shortStay ? (
            <section className="rounded-xl border border-border bg-white p-3  ">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Short-stay pricing &amp; rules
              </h2>
              <dl className="mt-1.5 space-y-1 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Nightly rate</dt>
                  <dd className="font-semibold text-ink ">{formatRwf(price.amount)}</dd>
                </div>
                {price.weekly ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Weekly rate</dt>
                    <dd className="font-semibold text-ink ">{formatRwf(price.weekly)}</dd>
                  </div>
                ) : null}
                {listing.cleaningFeeRwf != null && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Cleaning fee</dt>
                    <dd className="font-medium text-ink ">{formatRwf(listing.cleaningFeeRwf)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Minimum stay</dt>
                  <dd className="font-medium text-ink ">{listing.minStayNights ?? 1} night{(listing.minStayNights ?? 1) === 1 ? "" : "s"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Booking mode</dt>
                  <dd className="font-medium text-ink ">{listing.shortStayBookingMode === "instant" ? "Instant" : "Request to book"}</dd>
                </div>
              </dl>
              {listing.shortStayCancellationPolicy && (
                <p className="mt-2 text-xs text-secondary">Cancellation policy: {listing.shortStayCancellationPolicy}</p>
              )}
              <p className="mt-2 text-xs text-muted">
                Excludes the one-time {formatRwf(UNLOCK_PRICE_RWF)} contact unlock.
              </p>
            </section>
          ) : (
          <section className="rounded-xl border border-border bg-white p-3  ">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Move-in costs
            </h2>
            <dl className="mt-1.5 space-y-1 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Monthly rent</dt>
                <dd className="font-semibold text-ink ">
                  {formatRwf(listing.rentRwf)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">
                  Deposit ({listing.depositMonths} mo)
                </dt>
                <dd className="font-medium text-ink ">
                  {formatRwf(listing.rentRwf * listing.depositMonths)}
                </dd>
              </div>
              {listing.advancePaymentMonths > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">
                    Advance ({listing.advancePaymentMonths} mo)
                  </dt>
                  <dd className="font-medium text-ink ">
                    {formatRwf(listing.rentRwf * listing.advancePaymentMonths)}
                  </dd>
                </div>
              )}
              {listing.utilityCostRwf != null && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Utilities / month</dt>
                  <dd className="font-medium text-ink ">
                    {formatRwf(listing.utilityCostRwf)}
                  </dd>
                </div>
              )}
              {listing.otherChargesRwf != null && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Other mandatory charges</dt>
                  <dd className="font-medium text-ink ">
                    {formatRwf(listing.otherChargesRwf)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3 border-t border-border pt-1 ">
                <dt className="font-semibold text-secondary ">
                  Estimated move-in
                </dt>
                <dd className="font-bold text-brand-600 ">
                  {formatRwf(moveIn)}
                </dd>
              </div>
            </dl>
            <p className="mt-1 text-xs text-muted">
              Excludes the one-time {formatRwf(UNLOCK_PRICE_RWF)} contact unlock.
            </p>
          </section>
          )}

          {listing.houseRules && (
            <section className="rounded-xl border border-border bg-white p-3  ">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
                House rules
              </h2>
              <p className="mt-1 text-sm text-secondary ">
                {listing.houseRules}
              </p>
            </section>
          )}

          {mapHref && (
            <section>
              <h2 className="mb-1.5 text-sm font-bold uppercase tracking-wide text-muted">
                Approximate location
              </h2>
              {mapEmbed && (
                <iframe
                  title={`Approximate map for ${listing.title}`}
                  src={mapEmbed}
                  className="h-56 w-full rounded-xl border border-border md:h-72 "
                  loading="lazy"
                />
              )}
              <a
                href={mapHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex min-h-11 items-center text-xs font-semibold text-brand-600 underline "
              >
                Open larger map
              </a>
              <p className="text-xs text-muted">
                Pin is rounded to protect the exact address.
              </p>
            </section>
          )}

          {nearby.length > 0 && (
            <section>
              <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
                More nearby
              </h2>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {nearby.map((item) => {
                  const itemCover = item.media[0];
                  return (
                    <Link
                      key={item.id}
                      href={`/listings/${item.id}`}
                      className="flex gap-3 rounded-xl border border-border bg-white p-2 transition-colors hover:border-brand-500  "
                    >
                      <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-muted ">
                        {itemCover ? (
                          <Image
                            src={itemCover.secureUrl}
                            alt={item.title}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink ">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {[
                            item.villageName,
                            item.sectorName,
                            item.districtName,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm font-bold text-brand-600 ">
                          {formatRwf(displayPrice(item, viewMode).amount)}
                          <span className="text-xs font-normal text-muted">/ {displayPrice(item, viewMode).unit}</span>
                          <AccommodationBadge mode={item.accommodationMode} />
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

function DetailSkeleton() {
  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-4 px-4 py-4 sm:px-6 xl:px-8">
      <div className="h-64 animate-pulse rounded-2xl bg-surface-muted " />
      <div className="h-6 w-2/3 animate-pulse rounded bg-surface-muted " />
      <div className="h-40 animate-pulse rounded-2xl bg-surface-muted " />
    </main>
  );
}

export default function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Detail params={params} />
    </Suspense>
  );
}
