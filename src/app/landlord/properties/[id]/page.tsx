import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { db } from "@/db";
import {
  auditLogs,
  availabilityEvents,
  listingMedia,
  moderationCases,
  verificationCases,
} from "@/db/schema";
import { authorizeListingAction } from "@/lib/landlord-auth";
import {
  isPubliclyVisible,
  landlordStatusLabel,
  listingCompleteness,
  listingReference,
} from "@/lib/landlord";
import { shortStayAmenityLabel, shortStayLabel } from "@/lib/short-stay";
import { getSeekerPhone } from "@/lib/seeker-session";

import {
  Badge,
  Panel,
  formatDate,
  formatRwf,
  statusTone,
} from "@/components/landlord/ui";

import { LandlordListingActions } from "../../landlord-listing-actions";
import { DuplicateDraftButton } from "../../duplicate-draft-button";
import { MediaOrderPanel } from "../../media-order-panel";

const ACTION_LABELS: Record<string, string> = {
  "listing.submitted": "Submitted for review",
  "listing.edited": "Listing details updated",
  "landlord.confirm": "Availability confirmed",
  "landlord.rented": "Marked as rented",
  "landlord.vacant": "Marked as available",
  "landlord.pause": "Listing paused",
  "landlord.resume": "Listing resumed",
  "landlord.renew": "Listing renewed",
  "landlord.representative_assigned": "Representative assigned",
  "landlord.representative_unassigned": "Representative unassigned",
};

function auditDetail(
  previousValue: string | null,
  newValue: string | null,
): string | null {
  if (!previousValue || !newValue) return null;
  try {
    const previous = JSON.parse(previousValue) as { rentRwf?: number };
    const next = JSON.parse(newValue) as { rentRwf?: number };
    if (
      typeof previous.rentRwf === "number" &&
      typeof next.rentRwf === "number" &&
      previous.rentRwf !== next.rentRwf
    ) {
      return `Rent ${formatRwf(previous.rentRwf)} to ${formatRwf(next.rentRwf)}`;
    }
  } catch {
    return null;
  }
  return null;
}

async function PropertyDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const { id } = await params;
  const authorization = await authorizeListingAction(
    phone,
    id,
    "properties.view",
  );
  if (!authorization.allowed || !authorization.listing) notFound();
  const listing = authorization.listing;
  const editAuthorization = await authorizeListingAction(
    phone,
    id,
    "properties.edit",
  );

  const [media, moderation, verification, events, changes] = await Promise.all([
    db.query.listingMedia.findMany({
      where: eq(listingMedia.listingId, listing.id),
      orderBy: [listingMedia.sortOrder],
    }),
    db.query.moderationCases.findFirst({
      where: eq(moderationCases.listingId, listing.id),
      orderBy: [desc(moderationCases.createdAt)],
    }),
    db.query.verificationCases.findFirst({
      where: eq(verificationCases.listingId, listing.id),
      orderBy: [desc(verificationCases.createdAt)],
    }),
    db.query.availabilityEvents.findMany({
      where: eq(availabilityEvents.listingId, listing.id),
      orderBy: [desc(availabilityEvents.createdAt)],
      limit: 8,
    }),
    db.query.auditLogs.findMany({
      where: and(
        eq(auditLogs.entityType, "listing"),
        eq(auditLogs.entityId, listing.id),
      ),
      orderBy: [desc(auditLogs.createdAt)],
      limit: 12,
    }),
  ]);

  const area = [listing.neighborhood, listing.sectorName, listing.districtName]
    .filter(Boolean)
    .join(", ");
  const publicReady = isPubliclyVisible(listing.status);
  const completeness = listingCompleteness({
    photoCount: media.length,
    publicDescription: listing.publicDescription,
    rentRwf: listing.rentRwf,
    neighborhood: listing.neighborhood,
    propertyType: listing.propertyType,
    identityVerifiedAt: listing.identityVerifiedAt,
    propertyVerifiedAt: listing.propertyVerifiedAt,
  });

  return (
    <main className="mx-auto w-full max-w-[1000px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">
            {listingReference(listing.id)}
          </p>
          <h1 className="mt-0.5 flex flex-wrap items-center gap-2 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
            {listing.title}
            <Badge
              label={landlordStatusLabel(listing.status)}
              tone={statusTone(listing.status)}
            />
            <AccommodationBadge mode={listing.accommodationMode} />
          </h1>
          <p className="mt-0.5 text-xs text-[#78847F]">
            {area || "Location not set"}
            {listing.expiresAt
              ? ` · expires ${formatDate(listing.expiresAt)}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {publicReady && (
            <Link
              href={`/listings/${listing.id}`}
              target="_blank"
              className="inline-flex min-h-10 items-center rounded-lg border border-[#D7DEDA] bg-white px-4 text-sm font-semibold text-[#26332F] hover:bg-[#F7F8F7]"
            >
              Preview
            </Link>
          )}
          {editAuthorization.allowed && (
            <Link
              href={`/landlord/properties/${listing.id}/edit`}
              className="inline-flex min-h-10 items-center rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62]"
            >
              Edit property
            </Link>
          )}
          {editAuthorization.allowed && (
            <DuplicateDraftButton listingId={listing.id} />
          )}
        </div>
      </div>

      {listing.status === "requires_correction" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <p className="font-black">Correction required</p>
          <p className="mt-0.5">
            {listing.moderationNote ??
              "Review the listing details and resubmit."}
          </p>
        </div>
      )}
      {listing.status === "rejected" && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <p className="font-black">Listing rejected</p>
          <p className="mt-0.5">
            {listing.moderationNote ?? "Contact support for more information."}
          </p>
          <Link
            href={`/landlord/support?listing=${listing.id}&category=appeal`}
            className="mt-1.5 inline-flex font-bold underline"
          >
            Appeal this decision
          </Link>
        </div>
      )}
      {listing.flagged && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <p className="font-black">Possible duplicate</p>
          <p className="mt-0.5">
            This listing looks similar to another one in your portfolio. Review
            the title, location, and rent before resubmitting.
          </p>
        </div>
      )}

      {media.length > 0 && (
        <MediaOrderPanel
          listingId={listing.id}
          photos={media.map((photo) => ({
            id: photo.id,
            secureUrl: photo.secureUrl,
          }))}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Panel title="Property details">
          <dl className="space-y-1.5 text-xs">
            {[
              ["Accommodation type", shortStayLabel(listing.accommodationMode)],
              ...(listing.nightlyRateRwf != null
                ? [["Nightly rate", formatRwf(listing.nightlyRateRwf)]]
                : []),
              ...(listing.weeklyRateRwf != null
                ? [["Weekly rate", formatRwf(listing.weeklyRateRwf)]]
                : []),
              ...(listing.maxGuests != null
                ? [["Max guests", String(listing.maxGuests)]]
                : []),
              ...(listing.shortStayAmenities.length > 0
                ? [["Short-stay amenities", listing.shortStayAmenities.map(shortStayAmenityLabel).join(", ")]]
                : []),
              ["Rent", formatRwf(listing.rentRwf)],
              ["Deposit", `${listing.depositMonths} month(s)`],
              ["Advance", `${listing.advancePaymentMonths} month(s)`],
              ["Service charge", formatRwf(listing.serviceChargeRwf)],
              ["Other charges", formatRwf(listing.otherChargesRwf)],
              ["Bedrooms", listing.bedrooms ?? "—"],
              ["Bathrooms", listing.bathrooms ?? "—"],
              ["Toilets", listing.toilets ?? "—"],
              ["Condition", listing.propertyCondition ?? "—"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <dt className="text-[#78847F]">{label}</dt>
                <dd className="font-semibold text-[#26332F]">
                  {String(value)}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Review status">
          <div className="space-y-1.5 text-xs">
            <p className="flex justify-between gap-2">
              <span className="text-[#78847F]">Moderation</span>
              <span className="font-semibold capitalize text-[#26332F]">
                {(moderation?.status ?? "pending").replaceAll("_", " ")}
              </span>
            </p>
            <p className="flex justify-between gap-2">
              <span className="text-[#78847F]">Property verification</span>
              <span className="font-semibold capitalize text-[#26332F]">
                {(verification?.status ?? "not submitted").replaceAll("_", " ")}
              </span>
            </p>
            <div className="pt-1">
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
                  Missing {completeness.missing.join(", ")}
                </p>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-[#9AA5A0]">
            Ownership is not verified automatically. A separate verification
            review may be required.
          </p>
          <div className="mt-3 border-t border-[#F1F4F2] pt-3">
            <LandlordListingActions
              listingId={listing.id}
              status={listing.status}
            />
            <Link
              href={`/landlord/support?listing=${listing.id}&category=listing`}
              className="mt-3 inline-flex text-xs font-bold text-[#087E73]"
            >
              Get help with this listing
            </Link>
          </div>
        </Panel>
      </div>

      <Panel title="Public description">
        <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#5C6964]">
          {listing.publicDescription ?? "No description."}
        </p>
        {listing.houseRules && (
          <>
            <h3 className="mt-3 text-xs font-black text-[#26332F]">
              House rules
            </h3>
            <p className="mt-0.5 whitespace-pre-wrap text-xs leading-relaxed text-[#5C6964]">
              {listing.houseRules}
            </p>
          </>
        )}
      </Panel>

      <Panel title="Availability history">
        {events.length === 0 ? (
          <p className="text-xs text-[#78847F]">No availability changes yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {events.map((event) => (
              <li
                key={event.id}
                className="flex justify-between gap-2 border-b border-[#F1F4F2] pb-1.5 text-xs last:border-0 last:pb-0"
              >
                <span className="capitalize text-[#26332F]">
                  {event.event.replaceAll("_", " ")}
                </span>
                <span className="text-xs text-[#9AA5A0]">
                  {formatDate(event.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="Change history"
        description="Price, status, and team changes for this property."
      >
        {changes.length === 0 ? (
          <p className="text-xs text-[#78847F]">
            No changes recorded yet. Edits and status updates will appear here.
          </p>
        ) : (
          <ul className="space-y-2">
            {changes.map((change) => {
              const detail = auditDetail(
                change.previousValue,
                change.newValue,
              );
              return (
                <li
                  key={change.id}
                  className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] pb-2 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#26332F]">
                      {ACTION_LABELS[change.action] ??
                        change.action.replaceAll(/[._]/g, " ")}
                    </p>
                    <p className="text-xs text-[#78847F]">
                      {change.actorRole === "representative"
                        ? "Representative"
                        : "Owner"}
                      {detail ? ` · ${detail}` : ""}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-[#9AA5A0]">
                    {formatDate(change.createdAt, true)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </main>
  );
}

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1000px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-40 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <PropertyDetail params={params} />
    </Suspense>
  );
}
