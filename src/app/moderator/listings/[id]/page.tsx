import { and, count, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { shortStayLabel } from "@/lib/short-stay";
import { db } from "@/db";
import {
  auditLogs,
  listingMedia,
  listings,
  moderationCases,
  reports,
  savedProperties,
  staff,
  unlocks,
  verificationCases,
} from "@/db/schema";
import {
  formatDate,
  formatRelative,
  formatRwf,
  listingReference,
  moderationActionLabel,
  moderationReasonLabel,
  moderationStatusLabel,
  moderationStatusTone,
  moderatorPermissions,
  reportCategoryLabel,
  reportReasonLabel,
} from "@/lib/moderator";
import {
  canAccessGeography,
  getStaffSession,
  type StaffSession,
} from "@/lib/staff-auth";

import { ListingReviewActions } from "../../moderator-actions";
import { Badge, Card, PageHeader } from "../../ui";

export const metadata = { title: "Review listing" };

function approvalMissingFields(
  listing: typeof listings.$inferSelect,
  photoCount: number,
): string[] {
  const missing: string[] = [];
  if (listing.title.trim().length < 5) missing.push("title");
  if ((listing.publicDescription ?? "").trim().length < 20) {
    missing.push("description");
  }
  if (!listing.neighborhood.trim()) missing.push("neighborhood");
  if (!listing.provinceCode || !listing.districtCode || !listing.sectorCode) {
    missing.push("location");
  }
  if (!listing.propertyType.trim()) missing.push("property type");
  if (Number(listing.rentRwf) <= 0) missing.push("rent");
  if (listing.landlordName.trim().length < 2) missing.push("landlord name");
  if (listing.landlordPhone.replace(/\D/g, "").length < 8) {
    missing.push("landlord phone");
  }
  if (photoCount === 0) missing.push("photos");
  return missing;
}

function boolList(listing: typeof listings.$inferSelect): string[] {
  const items: [boolean, string][] = [
    [listing.hasWater, "Water"],
    [listing.hasElectricity, "Electricity"],
    [listing.hasInternet, "Internet"],
    [listing.privateBathroom, "Private bathroom"],
    [listing.privateToilet, "Private toilet"],
    [listing.hasKitchen, "Kitchen"],
    [listing.hasParking, "Parking"],
    [listing.fencedCompound, "Fenced compound"],
    [listing.tiledFloor, "Tiled floor"],
    [listing.furnished, "Furnished"],
    [listing.isShared, "Shared"],
  ];
  return items.filter(([enabled]) => enabled).map(([, label]) => label);
}

async function ReviewDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session: StaffSession | null = await getStaffSession();
  if (!session) redirect("/admin/login?next=/moderator");
  const { id } = await params;

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, id),
  });
  if (!listing) notFound();
  if (
    !canAccessGeography(session, {
      provinceCode: listing.provinceCode,
      districtCode: listing.districtCode,
    })
  ) {
    notFound();
  }

  const permissions = moderatorPermissions(session);

  const [media, cases, verification, reportRows, auditRows, [unlockRow], [savedRow]] =
    await Promise.all([
      db.query.listingMedia.findMany({
        where: eq(listingMedia.listingId, listing.id),
        orderBy: [listingMedia.sortOrder],
      }),
      db.query.moderationCases.findMany({
        where: eq(moderationCases.listingId, listing.id),
        orderBy: [desc(moderationCases.createdAt)],
        limit: 8,
      }),
      db.query.verificationCases.findFirst({
        where: eq(verificationCases.listingId, listing.id),
        orderBy: [desc(verificationCases.createdAt)],
      }),
      db.query.reports.findMany({
        where: eq(reports.listingId, listing.id),
        orderBy: [desc(reports.createdAt)],
        limit: 10,
      }),
      db.query.auditLogs.findMany({
        where: and(
          eq(auditLogs.entityType, "listing"),
          eq(auditLogs.entityId, listing.id),
        ),
        orderBy: [desc(auditLogs.createdAt)],
        limit: 12,
      }),
      db
        .select({ n: count() })
        .from(unlocks)
        .where(
          and(
            eq(unlocks.listingId, listing.id),
            eq(unlocks.status, "completed"),
          ),
        ),
      db
        .select({ n: count() })
        .from(savedProperties)
        .where(eq(savedProperties.listingId, listing.id)),
    ]);

  const caseRows = cases.length
    ? await db
        .select({
          id: moderationCases.id,
          assignedName: staff.name,
        })
        .from(moderationCases)
        .leftJoin(staff, eq(moderationCases.assignedStaffId, staff.id))
        .where(eq(moderationCases.listingId, listing.id))
    : [];
  const assignedNameById = new Map(
    caseRows.map((row) => [row.id, row.assignedName]),
  );

  const latestCase = cases[0] ?? null;
  const assignedToMe = session.isBootstrap
    ? latestCase?.status === "under_review" && !latestCase.assignedStaffId
    : latestCase?.assignedStaffId === session.staffId;
  const area =
    [
      listing.neighborhood,
      listing.villageName,
      listing.cellName,
      listing.sectorName,
      listing.districtName,
      listing.provinceName,
    ]
      .filter(Boolean)
      .join(", ") || "Location not recorded";
  const amenities = boolList(listing);
  const publicReady = ["available", "approved"].includes(listing.status);
  const approvalMissing = approvalMissingFields(listing, media.length);
  const ownSubmission = Boolean(
    session.staffId &&
      listing.landlordUserId &&
      listing.landlordUserId === session.staffId,
  );

  return (
    <>
      <PageHeader
        eyebrow={`${listingReference(listing.id)} · Property moderation`}
        title={listing.title}
        description={`${area} · Submitted ${formatDate(listing.createdAt, true)}`}
        actions={
          <>
            <Badge tone={moderationStatusTone(listing.status)}>
              {moderationStatusLabel(listing.status)}
            </Badge>
            <AccommodationBadge mode={listing.accommodationMode} />
            <Link
              href="/moderator/queue"
              className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
            >
              Back to queue
            </Link>
            {publicReady && (
              <Link
                href={`/listings/${listing.id}`}
                target="_blank"
                className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
              >
                Public page
              </Link>
            )}
          </>
        }
      />

      <div className="grid gap-4 px-4 py-5 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#26332F]">Photos</h2>
              <span className="text-xs text-[#78847F]">
                {media.length} photo{media.length === 1 ? "" : "s"}
              </span>
            </div>
            {media.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-[#D9E2DD] bg-[#F7F8F7] px-4 py-8 text-center text-xs text-[#78847F]">
                No photos were uploaded with this listing.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                <div className="overflow-hidden rounded-xl border border-[#E5EAE7] bg-[#F7F8F7]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={media[0].secureUrl}
                    alt=""
                    className="h-72 w-full object-cover sm:h-80"
                  />
                </div>
                {media.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {media.slice(1).map((photo) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={photo.id}
                        src={photo.secureUrl}
                        alt=""
                        className="h-20 w-28 shrink-0 rounded-lg border border-[#E5EAE7] object-cover"
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Listing details
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#5C6964]">
              {listing.publicDescription?.trim() ||
                "No public description was provided."}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
              {[
                ["Accommodation type", shortStayLabel(listing.accommodationMode)],
                ...(listing.nightlyRateRwf != null
                  ? [["Nightly rate", formatRwf(listing.nightlyRateRwf)]]
                  : []),
                ["Rent", formatRwf(listing.rentRwf)],
                ["Deposit", `${listing.depositMonths} month(s)`],
                ["Advance", `${listing.advancePaymentMonths} month(s)`],
                ["Service charge", formatRwf(listing.serviceChargeRwf)],
                ["Other charges", formatRwf(listing.otherChargesRwf)],
                ["Type", listing.propertyType.replaceAll("_", " ")],
                ["Bedrooms", String(listing.bedrooms ?? "-")],
                ["Bathrooms", String(listing.bathrooms ?? "-")],
                ["Toilets", String(listing.toilets ?? "-")],
                ["Condition", listing.propertyCondition ?? "-"],
                ["Water", listing.waterType ?? "-"],
                ["Electricity", listing.electricityType ?? "-"],
                ["Walk to road", listing.walkToRoadMins ? `${listing.walkToRoadMins} min` : "-"],
                ["Landmark", listing.landmark ?? "-"],
                ["House rules", listing.houseRules ?? "-"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-2">
                  <dt className="text-[#78847F]">{label}</dt>
                  <dd className="text-right font-semibold capitalize text-[#26332F]">
                    {String(value)}
                  </dd>
                </div>
              ))}
            </dl>
            {amenities.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {amenities.map((item) => (
                  <span
                    key={item}
                    className="rounded-full bg-[#F1F4F2] px-2 py-0.5 text-xs font-bold text-[#5C6964]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#26332F]">
                Renter reports
              </h2>
              <Link
                href="/moderator/reports"
                className="text-xs font-bold text-[#087E73] hover:underline"
              >
                Open report queue
              </Link>
            </div>
            {reportRows.length === 0 ? (
              <p className="mt-3 text-sm text-[#78847F]">
                No renter reports have been filed for this listing.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {reportRows.map((report) => (
                  <li
                    key={report.id}
                    className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#26332F]">
                          {reportCategoryLabel(report.category)}
                        </p>
                        <p className="text-xs text-[#78847F]">
                          {reportReasonLabel(report.reason)} ·{" "}
                          {formatRelative(report.createdAt)}
                        </p>
                      </div>
                      <Badge
                        tone={
                          report.adminStatus === "open"
                            ? "amber"
                            : report.adminStatus === "confirmed_refunded"
                              ? "teal"
                              : "gray"
                        }
                      >
                        {report.adminStatus.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    {report.details && (
                      <p className="mt-1 text-xs leading-5 text-[#5C6964]">
                        {report.details}
                      </p>
                    )}
                    {report.resolutionNote && (
                      <p className="mt-1 text-xs leading-5 text-[#78847F]">
                        Resolution: {report.resolutionNote}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Moderation history
            </h2>
            {cases.length === 0 ? (
              <p className="mt-3 text-sm text-[#78847F]">
                No moderation case has been recorded yet.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {cases.map((item) => (
                  <li
                    key={item.id}
                    className="border-t border-[#F1F4F2] pt-3 first:border-0 first:pt-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#26332F]">
                        {moderationStatusLabel(item.status)}
                      </p>
                      <span className="text-xs text-[#9AA5A0]">
                        {formatDate(item.createdAt, true)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#78847F]">
                      {moderationReasonLabel(item.reason)}
                      {assignedNameById.get(item.id)
                        ? ` · ${assignedNameById.get(item.id)}`
                        : ""}
                    </p>
                    {item.notes && (
                      <p className="mt-1 text-xs leading-5 text-[#5C6964]">
                        {item.notes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {auditRows.length > 0 && (
              <div className="mt-4 border-t border-[#F1F4F2] pt-3">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                  Audit trail
                </p>
                <ul className="mt-2 space-y-2">
                  {auditRows.map((row) => (
                    <li key={row.id} className="text-xs text-[#78847F]">
                      <span className="font-semibold text-[#26332F]">
                        {moderationActionLabel(row.action)}
                      </span>{" "}
                      · {row.actor} · {formatRelative(row.createdAt)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Moderator decision
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#78847F]">
              Approve when the listing is accurate and complete. Request a
              correction when the landlord can fix the problem.
            </p>
            {latestCase?.status && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={moderationStatusTone(latestCase.status)}>
                  {moderationStatusLabel(latestCase.status)}
                </Badge>
                {assignedToMe && <Badge tone="teal">Assigned to you</Badge>}
                {!assignedToMe && latestCase.assignedStaffId && (
                  <span className="text-xs text-[#78847F]">
                    Assigned to {assignedNameById.get(latestCase.id) ?? "another reviewer"}
                  </span>
                )}
              </div>
            )}
            <div className="mt-3">
              <ListingReviewActions
                listingId={listing.id}
                status={listing.status}
                assignedToMe={Boolean(assignedToMe)}
                flagged={listing.flagged}
                ownSubmission={ownSubmission}
                approvalMissing={approvalMissing}
                canView={permissions.canView}
                canApprove={permissions.canApprove}
                canReject={permissions.canReject}
                canSuspend={permissions.canSuspend}
                canRestore={permissions.canRestore}
              />
            </div>
            {listing.moderationNote && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
                Existing note: {listing.moderationNote}
              </p>
            )}
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">Landlord</h2>
            <dl className="mt-2 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Name</dt>
                <dd className="font-semibold text-[#26332F]">
                  {listing.landlordName}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Phone</dt>
                <dd className="font-semibold text-[#26332F]">
                  {listing.landlordPhone}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Last verified</dt>
                <dd className="font-semibold text-[#26332F]">
                  {formatDate(listing.lastVerifiedAt)}
                </dd>
              </div>
            </dl>
            <a
              href={`tel:${listing.landlordPhone}`}
              className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
            >
              Call landlord
            </a>
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Verification and reach
            </h2>
            <dl className="mt-2 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Property verification</dt>
                <dd className="font-semibold capitalize text-[#26332F]">
                  {(verification?.status ?? "not submitted").replaceAll("_", " ")}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Identity verified</dt>
                <dd className="font-semibold text-[#26332F]">
                  {listing.identityVerifiedAt
                    ? formatDate(listing.identityVerifiedAt)
                    : "Not recorded"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Views</dt>
                <dd className="font-semibold text-[#26332F]">
                  {listing.viewCount}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Completed unlocks</dt>
                <dd className="font-semibold text-[#26332F]">
                  {Number(unlockRow?.n ?? 0)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Saved by renters</dt>
                <dd className="font-semibold text-[#26332F]">
                  {Number(savedRow?.n ?? 0)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Expires</dt>
                <dd className="font-semibold text-[#26332F]">
                  {formatDate(listing.expiresAt)}
                </dd>
              </div>
            </dl>
            {latestCase?.notes && (
              <p className="mt-2 text-xs leading-5 text-[#78847F]">
                Latest case note: {latestCase.notes}
              </p>
            )}
          </Card>

          {listing.flagged && (
            <Card>
              <h2 className="text-sm font-black text-[#B83824]">
                Flagged for attention
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#78847F]">
                {listing.flagReason?.replaceAll("_", " ") ??
                  "This listing was flagged by the system."}
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

export default function ModeratorListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <div className="h-40 animate-pulse rounded-2xl bg-[#EEF2EF]" />
        </div>
      }
    >
      <ReviewDetail params={params} />
    </Suspense>
  );
}
