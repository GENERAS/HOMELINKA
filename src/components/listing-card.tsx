import Link from "next/link";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { PropertyPhotoCarousel } from "@/components/property-photo-carousel";
import { SaveButton } from "@/components/save-button";
import { PROPERTY_TYPES } from "@/lib/listings";
import { displayPrice, type BrowsingMode } from "@/lib/short-stay";

export type ListingCardData = {
  id: string;
  title: string;
  neighborhood: string;
  provinceName: string | null;
  districtName: string | null;
  sectorName: string | null;
  villageName: string | null;
  propertyType: string;
  accommodationMode?: unknown;
  rentRwf: number;
  nightlyRateRwf?: number | null;
  weeklyRateRwf?: number | null;
  maxGuests?: number | null;
  beds?: number | null;
  depositMonths: number;
  advancePaymentMonths?: number;
  bedrooms?: number | null;
  bathrooms?: number | null;
  waterType: string | null;
  electricityType: string | null;
  walkToRoadMins: number | null;
  status: string;
  createdAt?: Date | string | null;
  lastVerifiedAt: Date | string | null;
  landlordVerifiedAt?: Date | string | null;
  identityVerifiedAt?: Date | string | null;
  propertyVerifiedAt?: Date | string | null;
  ownershipVerifiedAt?: Date | string | null;
  distanceKm?: number;
  isFeatured?: boolean | null;
  media: { id: string; secureUrl: string }[];
};

function freshness(date: Date | string | null): string {
  if (!date) return "Availability unconfirmed";
  const then = new Date(date).getTime();
  const mins = Math.max(0, Math.round((Date.now() - then) / 60_000));
  if (mins < 1) return "Confirmed just now";
  if (mins < 60) return `Confirmed ${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `Confirmed ${hours}h ago`;
  return `Confirmed ${Math.round(hours / 24)}d ago`;
}
function listedAgo(date: Date | string): string {
  const then = new Date(date).getTime();
  const mins = Math.max(0, Math.round((Date.now() - then) / 60_000));
  if (mins < 60) return "just now";
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 8) return `${days}d ago`;
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
function formatRwf(amount: number): string {
  return `${amount.toLocaleString("en-US")} RWF`;
}

export function ListingCard({ listing, mode = "long_term", headingLevel = 2, priority = false, layout = "grid" }: { listing: ListingCardData; mode?: BrowsingMode; headingLevel?: 2 | 3; priority?: boolean; layout?: "grid" | "list" }) {
  const rented = listing.status === "rented";
  const price = displayPrice(listing, mode);
  const typeLabel = PROPERTY_TYPES.find((t) => t.value === listing.propertyType)?.label ?? listing.propertyType.replaceAll("_", " ");
  const areaLabel = [listing.villageName, listing.sectorName ?? listing.neighborhood, listing.districtName].filter(Boolean).join(", ");
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const verifications = [
    listing.landlordVerifiedAt ? "Phone verified" : null,
    listing.identityVerifiedAt ? "ID verified" : null,
    listing.ownershipVerifiedAt ? "Ownership verified" : null,
    listing.propertyVerifiedAt ? "Property confirmed" : null,
  ].filter((label): label is string => Boolean(label));

  const photo = (
    <div className="relative">
      <PropertyPhotoCarousel href={`/listings/${listing.id}`} title={listing.title} area={areaLabel} media={listing.media} priority={priority} sizes={layout === "list" ? "(max-width: 639px) 92vw, 240px" : "(max-width: 519px) 78vw, (max-width: 767px) 50vw, (max-width: 1023px) 50vw, (max-width: 1439px) 33vw, 25vw"} />
      <div className="absolute left-3 top-3 z-30 flex flex-wrap gap-1.5">
        <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm " + (rented ? "bg-red-600 text-white" : "bg-white/95 text-brand-700")}>
          <span aria-hidden="true" className={"h-2 w-2 rounded-full " + (rented ? "bg-white" : "bg-brand-500")} />
          {rented ? "Rented" : "Available"}
        </span>
        {listing.isFeatured && !rented && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-amber-950 shadow-sm">
            Featured
          </span>
        )}
      </div>
      <div className="absolute right-3 top-3 z-30">
        <SaveButton listing={{ id: listing.id, title: listing.title, rentRwf: listing.rentRwf, area: areaLabel, image: listing.media[0]?.secureUrl, depositMonths: listing.depositMonths, advancePaymentMonths: listing.advancePaymentMonths, propertyType: listing.propertyType, accommodationMode: listing.accommodationMode as string | undefined, nightlyRateRwf: listing.nightlyRateRwf, weeklyRateRwf: listing.weeklyRateRwf, status: listing.status }} />
      </div>
      {rented && <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/45"><span className="rotate-[-6deg] rounded-lg bg-red-600 px-4 py-2 text-lg font-extrabold tracking-wide text-white shadow-lg">RENTED</span></div>}
    </div>
  );

  const details = (
    <div className={layout === "list" ? "min-w-0 flex-1 py-3 sm:py-1" : "pt-3"}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Heading className="truncate text-base font-semibold leading-tight text-ink">
            <Link href={`/listings/${listing.id}`} className="inline-flex min-h-11 items-center hover:underline">{listing.title}</Link>
          </Heading>
          <p className="mt-0.5 truncate text-sm text-muted">{typeLabel}{areaLabel ? ` in ${areaLabel}` : ""}</p>
        </div>
        {listing.distanceKm != null && <p className="shrink-0 text-xs font-medium text-brand-600">{listing.distanceKm < 1 ? "< 1 km" : `${listing.distanceKm.toFixed(1)} km`}</p>}
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
          <span className="font-bold text-ink">{formatRwf(price.amount)}</span>
          <span className="text-xs text-muted">/ {price.unit}</span>
          {price.weekly ? <span className="text-xs font-medium text-brand-700">· {formatRwf(price.weekly)} / week</span> : null}
        </p>
        <AccommodationBadge mode={listing.accommodationMode ?? "long_term"} />
      </div>
      <p className="text-xs text-muted">
        {mode === "short_stay"
          ? `${listing.maxGuests ?? 2} guests${(listing.beds ?? 0) > 0 ? ` - ${listing.beds} bed` : ""}${(listing.bathrooms ?? 0) > 0 ? ` - ${listing.bathrooms} bath` : ""}`
          : `Deposit ${listing.depositMonths} mo${(listing.advancePaymentMonths ?? 0) > 0 ? ` + ${listing.advancePaymentMonths} mo advance` : ""}${(listing.bedrooms ?? 0) > 0 ? ` - ${listing.bedrooms} bed` : ""}${(listing.bathrooms ?? 0) > 0 ? ` - ${listing.bathrooms} bath` : ""}`}
      </p>

      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
        {rented ? <span className="font-semibold text-red-700">Rented</span> : <span className="font-semibold text-brand-700">Available</span>}
        <span aria-hidden="true">-</span>
        <span>{freshness(listing.lastVerifiedAt)}</span>
        {listing.createdAt && <><span aria-hidden="true">-</span><span>Listed {listedAgo(listing.createdAt)}</span></>}
      </p>

      {verifications.length > 0 && (
        <ul aria-label="Listing verification" className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-xs font-medium text-brand-700">
          {verifications.map((label) => <li key={label}>{label}</li>)}
        </ul>
      )}
    </div>
  );

  if (layout === "list") {
    return (
      <article className="min-w-0 rounded-2xl border border-border bg-white p-3 transition-colors hover:border-brand-300">
        <div className="sm:flex sm:gap-4">
          <div className="min-w-0 sm:w-56 sm:shrink-0">{photo}</div>
          {details}
        </div>
      </article>
    );
  }

  return (
    <article className="min-w-0">
      {photo}
      {details}
    </article>
  );
}
