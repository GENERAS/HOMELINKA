import Link from "next/link";

import { AccommodationBadge } from "@/components/accommodation-badge";

import {
  ageInHours,
  formatRelative,
  formatRwf,
  listingReference,
  loadAssignments,
  loadModerationHistory,
  loadModerationQueue,
  moderationActionLabel,
  moderationStatusLabel,
  moderationStatusTone,
  moderatorSummary,
  scopeLabel,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

export const metadata = { title: "Moderator overview" };

export default async function ModeratorOverviewPage() {
  const session = await getStaffSession();
  if (!session) return null;

  const [summary, queue, assignments, history] = await Promise.all([
    moderatorSummary(session),
    loadModerationQueue(session, { limit: 6 }),
    loadAssignments(session, 5),
    loadModerationHistory(session, 6),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Moderator dashboard"
        title="Review with confidence"
        description="Work through new property submissions, resolve reported listings and keep the marketplace accurate and trustworthy."
        actions={
          <>
            <span className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964]">
              {scopeLabel(session)}
            </span>
            <Link
              href="/moderator/queue"
              className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
            >
              Open review queue
            </Link>
          </>
        }
      />

      <div className="space-y-6 px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label="Pending"
            value={summary.pending}
            hint="New submissions waiting"
            href="/moderator/queue?status=pending"
          />
          <Stat
            label="Under review"
            value={summary.underReview}
            hint="Reviews already started"
            href="/moderator/queue?status=under_review"
          />
          <Stat
            label="Needs correction"
            value={summary.needsCorrection}
            hint="Waiting for landlord edits"
            href="/moderator/corrections"
          />
          <Stat
            label="Approved"
            value={summary.approved}
            hint="Visible in the marketplace"
            href="/moderator/approved"
          />
          <Stat
            label="Flagged"
            value={summary.flagged}
            hint="Trust and safety signals"
            href="/moderator/suspicious"
          />
          <Stat
            label="Open reports"
            value={summary.openReports}
            hint="Renter reports to check"
            href="/moderator/reports"
          />
          <Stat
            label="My assignments"
            value={summary.assignedToMe}
            hint="Reviews assigned to you"
            href="/moderator/assignments"
          />
          <Stat
            label="Decided today"
            value={summary.decidedToday}
            hint="Your team's decisions"
            href="/moderator/history"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <section className="space-y-3 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-black text-[#26332F]">
                  Oldest waiting
                </h2>
                <p className="text-xs text-[#78847F]">
                  Oldest submissions appear first so no landlord waits too long.
                </p>
              </div>
              <Link
                href="/moderator/queue"
                className="text-xs font-bold text-[#087E73] hover:underline"
              >
                See all
              </Link>
            </div>
            {queue.length === 0 ? (
              <EmptyState
                title="The queue is clear"
                description="No listings are waiting for review in your scope right now."
                actionHref="/moderator/history"
                actionLabel="View decision history"
              />
            ) : (
              <div className="space-y-3">
                {queue.map((listing) => (
                  <Link
                    key={listing.id}
                    href={`/moderator/listings/${listing.id}`}
                    className="block rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_1px_2px_rgba(38,51,47,0.04)] transition-colors hover:border-[#087E73]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                          {listingReference(listing.id)} ·{" "}
                          {ageInHours(listing.createdAt)}h old
                        </p>
                        <p className="mt-0.5 truncate text-sm font-black text-[#26332F]">
                          {listing.title}
                        </p>
                        <p className="truncate text-xs text-[#78847F]">
                          {[listing.neighborhood, listing.sectorName, listing.districtName]
                            .filter(Boolean)
                            .join(", ") || "Location not recorded"}
                        </p>
                      </div>
                      <Badge tone={moderationStatusTone(listing.status)}>
                        {moderationStatusLabel(listing.status)}
                      </Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#78847F]">
                      <span className="font-bold text-[#26332F]">
                        {formatRwf(listing.rentRwf)}
                      </span>
                      <AccommodationBadge mode={listing.accommodationMode} />
                      <span>{listing.mediaCount} photo(s)</span>
                      <span>{listing.landlordName}</span>
                      {listing.openReports > 0 && (
                        <span className="font-bold text-[#B83824]">
                          {listing.openReports} open report(s)
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <div className="space-y-4">
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#26332F]">
                  My assignments
                </h2>
                <Link
                  href="/moderator/assignments"
                  className="text-xs font-bold text-[#087E73] hover:underline"
                >
                  View
                </Link>
              </div>
              {assignments.length === 0 ? (
                <p className="mt-3 text-sm text-[#78847F]">
                  Claim a listing from the queue to keep your active reviews
                  here.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#F1F4F2]">
                  {assignments.map((item) => (
                    <li key={item.id} className="py-2.5 first:pt-0">
                      <Link
                        href={`/moderator/listings/${item.listingId}`}
                        className="block truncate text-xs font-bold text-[#26332F] hover:text-[#087E73]"
                      >
                        {item.listingTitle}
                      </Link>
                      <p className="truncate text-xs text-[#78847F]">
                        {item.neighborhood}
                        {item.districtName ? `, ${item.districtName}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#26332F]">
                  Recent decisions
                </h2>
                <Link
                  href="/moderator/history"
                  className="text-xs font-bold text-[#087E73] hover:underline"
                >
                  History
                </Link>
              </div>
              {history.length === 0 ? (
                <p className="mt-3 text-sm text-[#78847F]">
                  Decisions appear here after the first review.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {history.map((row) => (
                    <li
                      key={row.id}
                      className="border-t border-[#F1F4F2] pt-3 first:border-0 first:pt-0"
                    >
                      <p className="text-xs font-bold text-[#26332F]">
                        {moderationActionLabel(row.action)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#78847F]">
                        {row.actor} · {formatRelative(row.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[#26332F]">
                Listing outcomes
              </h2>
              <p className="text-xs text-[#78847F]">
                Move from review decision to published, correction, rejection
                and risk follow-up.
              </p>
            </div>
            <Link
              href="/moderator/queue"
              className="text-xs font-bold text-[#087E73] hover:underline"
            >
              Review queue
            </Link>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
            {[
              {
                href: "/moderator/approved",
                label: "Approved listings",
                body: `${summary.approved} live listing${summary.approved === 1 ? "" : "s"}`,
              },
              {
                href: "/moderator/corrections",
                label: "Needs correction",
                body: `${summary.needsCorrection} waiting on landlord`,
              },
              {
                href: "/moderator/rejected",
                label: "Rejected listings",
                body: "Review rejections and appeals",
              },
              {
                href: "/moderator/duplicates",
                label: "Duplicate detection",
                body: "Compare possible repeat listings",
              },
              {
                href: "/moderator/suspicious",
                label: "Suspicious listings",
                body: `${summary.flagged} flagged for attention`,
              },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3 transition-colors hover:border-[#087E73] hover:bg-white"
              >
                <p className="text-xs font-bold text-[#26332F]">{item.label}</p>
                <p className="mt-0.5 text-xs leading-5 text-[#78847F]">
                  {item.body}
                </p>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">
            What good moderation looks like
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              {
                title: "Verify the basics",
                body: "Check the area, rent, deposit and property type against the landlord's details and photos.",
              },
              {
                title: "Ask, do not guess",
                body: "If photos are unclear or charges are missing, request a correction instead of rejecting outright.",
              },
              {
                title: "Record the decision",
                body: "Use a clear note so landlords understand what changed and other staff can follow the case.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3"
              >
                <p className="text-xs font-bold text-[#26332F]">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-[#78847F]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
