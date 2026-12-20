import Link from "next/link";
import { Suspense } from "react";

import {
  formatRelative,
  loadReportQueue,
  moderatorPermissions,
  moderationStatusLabel,
  moderationStatusTone,
  reportCategoryLabel,
  reportReasonLabel,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { ReportActions } from "../report-actions";
import { Badge, EmptyState, FilterLink, PageHeader } from "../ui";

export const metadata = { title: "Reported listings" };

const TABS = [
  { key: "open", label: "Open", href: "/moderator/reports" },
  {
    key: "dismissed",
    label: "Dismissed",
    href: "/moderator/reports?status=dismissed",
  },
  {
    key: "confirmed_refunded",
    label: "Confirmed",
    href: "/moderator/reports?status=confirmed_refunded",
  },
  { key: "all", label: "All reports", href: "/moderator/reports?status=all" },
];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function ReportQueue({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getStaffSession();
  if (!session) return null;

  const params = await searchParams;
  const status = first(params.status) ?? "open";
  const reports = await loadReportQueue(session, status);
  const permissions = moderatorPermissions(session);

  return (
    <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <FilterLink
            key={tab.key}
            href={tab.href}
            active={status === tab.key}
          >
            {tab.label}
          </FilterLink>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-[#78847F]">
          {reports.length} report{reports.length === 1 ? "" : "s"} in this view
        </p>
      </div>

      {reports.length === 0 ? (
        <EmptyState
          title="No reports in this view"
          description="Renter reports about listings in your scope will appear here."
          actionHref="/moderator/queue"
          actionLabel="Open review queue"
        />
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <article
              key={report.id}
              className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_1px_2px_rgba(38,51,47,0.04)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                    {reportCategoryLabel(report.category)} ·{" "}
                    {formatRelative(report.createdAt)}
                  </p>
                  <Link
                    href={`/moderator/listings/${report.listingId}`}
                    className="mt-0.5 block truncate text-sm font-black text-[#26332F] hover:text-[#087E73]"
                  >
                    {report.listingTitle}
                  </Link>
                  <p className="truncate text-xs text-[#78847F]">
                    {[report.neighborhood, report.districtName]
                      .filter(Boolean)
                      .join(", ") || "Location not recorded"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={moderationStatusTone(report.listingStatus)}>
                    {moderationStatusLabel(report.listingStatus)}
                  </Badge>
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
              </div>

              <div className="mt-3 grid gap-2 rounded-xl bg-[#F7F8F7] p-3 text-[11px] sm:grid-cols-2">
                <p>
                  <span className="text-[#78847F]">Reason: </span>
                  <span className="font-semibold text-[#26332F]">
                    {reportReasonLabel(report.reason)}
                  </span>
                </p>
                <p>
                  <span className="text-[#78847F]">Reported by: </span>
                  <span className="font-semibold text-[#26332F]">
                    {report.seekerPhone}
                  </span>
                </p>
                {report.details && (
                  <p className="sm:col-span-2">
                    <span className="text-[#78847F]">Details: </span>
                    <span className="text-[#5C6964]">{report.details}</span>
                  </p>
                )}
                {report.evidence && (
                  <p className="sm:col-span-2">
                    <span className="text-[#78847F]">Evidence: </span>
                    <a
                      href={report.evidence}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#087E73] hover:underline"
                    >
                      Open attachment
                    </a>
                  </p>
                )}
                {report.resolutionNote && (
                  <p className="sm:col-span-2">
                    <span className="text-[#78847F]">Resolution: </span>
                    <span className="text-[#5C6964]">
                      {report.resolutionNote}
                    </span>
                  </p>
                )}
              </div>

              {report.adminStatus === "open" ? (
                <div className="mt-3">
                  <ReportActions
                    reportId={report.id}
                    listingId={report.listingId}
                    listingStatus={report.listingStatus}
                    canReject={permissions.canReject}
                    canSuspend={permissions.canSuspend}
                  />
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={`/moderator/listings/${report.listingId}`}
                    className="inline-flex min-h-8 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
                  >
                    View listing
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ModeratorReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <PageHeader
        eyebrow="Renter reports"
        title="Reported listings"
        description="Check reports of inaccurate listings, broker fees or safety concerns. Refunds are handled separately by finance."
        actions={
          <Link
            href="/moderator/queue"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Review queue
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
        <ReportQueue searchParams={searchParams} />
      </Suspense>
    </>
  );
}
