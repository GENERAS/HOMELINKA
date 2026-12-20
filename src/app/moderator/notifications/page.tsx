import Link from "next/link";
import { Suspense } from "react";

import {
  formatRelative,
  loadAssignments,
  loadModerationQueue,
  loadReportQueue,
  moderatorSummary,
  reportCategoryLabel,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "../ui";

export const metadata = { title: "Moderator notifications" };

async function WorkAlerts() {
  const session = await getStaffSession();
  if (!session) return null;
  const [summary, assignments, reports, flagged] = await Promise.all([
    moderatorSummary(session),
    loadAssignments(session, 8),
    loadReportQueue(session, "open"),
    loadModerationQueue(session, { flagged: true, limit: 8 }),
  ]);

  const total =
    assignments.length + reports.length + flagged.length + summary.needsCorrection;

  return (
    <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="My assignments"
          value={summary.assignedToMe}
          hint="Active reviews"
          href="/moderator/assignments"
        />
        <Stat
          label="Open reports"
          value={summary.openReports}
          hint="Renter complaints"
          href="/moderator/reports"
        />
        <Stat
          label="Flagged"
          value={summary.flagged}
          hint="Trust and safety"
          href="/moderator/suspicious"
        />
        <Stat
          label="Corrections"
          value={summary.needsCorrection}
          hint="Waiting on landlords"
          href="/moderator/corrections"
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-[#26332F]">Work alerts</h2>
            <p className="text-[11px] text-[#78847F]">
              Derived from your active assignments, open reports and listing
              flags. {total} item{total === 1 ? "" : "s"} need attention.
            </p>
          </div>
          <Link
            href="/moderator/queue"
            className="text-xs font-bold text-[#087E73] hover:underline"
          >
            Open queue
          </Link>
        </div>

        {total === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No alerts right now"
              description="New assignments, renter reports, corrections and flagged listings will appear here."
              actionHref="/moderator/queue"
              actionLabel="Open review queue"
            />
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-[#F1F4F2]">
            {assignments.map((item) => (
              <li key={`assignment-${item.id}`} className="py-3">
                <Link
                  href={`/moderator/listings/${item.listingId}`}
                  className="flex flex-wrap items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Badge tone="teal">Assignment</Badge>
                      <span className="text-[10px] text-[#9AA5A0]">
                        {formatRelative(item.updatedAt)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-bold text-[#26332F]">
                      Continue reviewing {item.listingTitle}
                    </p>
                    <p className="truncate text-[11px] text-[#78847F]">
                      {item.neighborhood}
                      {item.districtName ? `, ${item.districtName}` : ""} ·{" "}
                      {item.landlordName}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#087E73]">
                    Continue
                  </span>
                </Link>
              </li>
            ))}

            {reports.slice(0, 8).map((report) => (
              <li key={`report-${report.id}`} className="py-3">
                <Link
                  href={`/moderator/listings/${report.listingId}`}
                  className="flex flex-wrap items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Badge tone="amber">Renter report</Badge>
                      <span className="text-[10px] text-[#9AA5A0]">
                        {formatRelative(report.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-bold text-[#26332F]">
                      {reportCategoryLabel(report.category)} ·{" "}
                      {report.listingTitle}
                    </p>
                    <p className="truncate text-[11px] text-[#78847F]">
                      {report.details || report.seekerPhone}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#087E73]">
                    Review
                  </span>
                </Link>
              </li>
            ))}

            {flagged.map((listing) => (
              <li key={`flag-${listing.id}`} className="py-3">
                <Link
                  href={`/moderator/listings/${listing.id}`}
                  className="flex flex-wrap items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Badge tone="coral">Flagged listing</Badge>
                      <span className="text-[10px] text-[#9AA5A0]">
                        {formatRelative(listing.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-bold text-[#26332F]">
                      {listing.title}
                    </p>
                    <p className="truncate text-[11px] text-[#78847F]">
                      {listing.flagReason?.replaceAll("_", " ") ??
                        "System flagged this listing"}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#087E73]">
                    Check
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="text-sm font-black text-[#26332F]">
          Alert preferences
        </h2>
        <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
          In-app moderation alerts are enabled for assigned reviews, open renter
          reports, flags and correction queues. Email or desktop delivery is not
          configured for staff accounts yet.
        </p>
        <Link
          href="/moderator/preferences"
          className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
        >
          View preferences
        </Link>
      </Card>
    </div>
  );
}

export default function ModeratorNotificationsPage() {
  return (
    <>
      <PageHeader
        eyebrow="My work"
        title="Notifications"
        description="Work alerts that need your attention. This dashboard derives alerts from live moderation data instead of a separate message inbox."
        actions={
          <Link
            href="/moderator/preferences"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Preferences
          </Link>
        }
      />
      <Suspense
        fallback={
          <div className="px-4 py-6 sm:px-6 lg:px-8">
            <div className="h-40 animate-pulse rounded-2xl bg-[#EEF2EF]" />
          </div>
        }
      >
        <WorkAlerts />
      </Suspense>
    </>
  );
}
