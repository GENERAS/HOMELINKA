import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";

import { db } from "@/db";
import {
  listings,
  renterListingViews,
  reports,
  savedProperties,
  unlocks,
} from "@/db/schema";
import {
  formatDate,
  formatRelative,
  reportCategoryLabel,
  reportStatusLabel,
} from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Badge, Card, EmptyState, PageHeader } from "../ui";
import { ReportForm } from "./report-form";

export const metadata = { title: "Reports & complaints" };

export default async function RenterReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string }>;
}) {
  const [phone, params] = await Promise.all([getSeekerPhone(), searchParams]);
  if (!phone) return null;

  const [reportRows, saved, unlocked, viewed] = await Promise.all([
    db
      .select({
        id: reports.id,
        listingId: reports.listingId,
        title: listings.title,
        category: reports.category,
        details: reports.details,
        evidence: reports.evidence,
        seekerStatus: reports.seekerStatus,
        resolutionNote: reports.resolutionNote,
        createdAt: reports.createdAt,
        resolvedAt: reports.resolvedAt,
      })
      .from(reports)
      .leftJoin(listings, eq(reports.listingId, listings.id))
      .where(eq(reports.seekerPhone, phone))
      .orderBy(desc(reports.createdAt)),
    db.query.savedProperties.findMany({
      where: eq(savedProperties.seekerPhone, phone),
      columns: { listingId: true, titleSnapshot: true },
    }),
    db
      .select({ id: listings.id, title: listings.title })
      .from(unlocks)
      .innerJoin(listings, eq(unlocks.listingId, listings.id))
      .where(
        and(eq(unlocks.seekerPhone, phone), eq(unlocks.status, "completed")),
      ),
    db.query.renterListingViews.findMany({
      where: eq(renterListingViews.seekerPhone, phone),
      columns: { listingId: true, titleSnapshot: true },
      limit: 20,
    }),
  ]);

  const candidates: { id: string; title: string }[] = [];
  const seen = new Set<string>();
  for (const item of unlocked) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      candidates.push(item);
    }
  }
  for (const item of saved) {
    if (item.listingId && !seen.has(item.listingId)) {
      seen.add(item.listingId);
      candidates.push({ id: item.listingId, title: item.titleSnapshot });
    }
  }
  for (const item of viewed) {
    if (item.listingId && !seen.has(item.listingId)) {
      seen.add(item.listingId);
      candidates.push({ id: item.listingId, title: item.titleSnapshot });
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Account & support"
        title="Reports & complaints"
        description="Tell us about a listing, landlord or contact issue. Reports are private and tracked to resolution."
      />
      <div className="grid gap-4 px-4 py-5 sm:px-6 lg:grid-cols-5 lg:px-8">
        <Card className="lg:col-span-2">
          <h2 className="text-sm font-black text-[#26332F]">New report</h2>
          <p className="mb-3 mt-1 text-xs leading-5 text-[#78847F]">
            Choose a home you saved, viewed or unlocked. Contact issues require a
            completed unlock.
          </p>
          <ReportForm
            candidates={candidates}
            initialListing={params.listing ?? ""}
          />
        </Card>

        <div className="space-y-3 lg:col-span-3">
          <h2 className="text-sm font-black text-[#26332F]">Your reports</h2>
          {reportRows.length === 0 ? (
            <EmptyState
              title="No reports filed"
              description="If a listing was inaccurate or a landlord asked for an off-platform fee, report it here."
            />
          ) : (
            reportRows.map((report) => (
              <Card key={report.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    {report.listingId ? (
                      <Link
                        href={`/listings/${report.listingId}`}
                        className="block truncate text-sm font-black text-[#26332F] hover:text-[#087E73]"
                      >
                        {report.title ?? "Property"}
                      </Link>
                    ) : (
                      <p className="text-sm font-black text-[#26332F]">
                        {report.title ?? "Property"}
                      </p>
                    )}
                    <p className="text-[11px] text-[#78847F]">
                      {reportCategoryLabel(report.category)} ·{" "}
                      {formatRelative(report.createdAt)}
                    </p>
                  </div>
                  <Badge
                    tone={
                      report.seekerStatus === "resolved"
                        ? "teal"
                        : report.seekerStatus === "submitted"
                          ? "amber"
                          : "gray"
                    }
                  >
                    {reportStatusLabel(report.seekerStatus)}
                  </Badge>
                </div>
                {report.details && (
                  <p className="mt-2 whitespace-pre-line text-xs leading-5 text-[#5C6964]">
                    {report.details}
                  </p>
                )}
                {report.evidence && (
                  <a
                    href={report.evidence}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-[11px] font-bold text-[#087E73] underline"
                  >
                    View evidence
                  </a>
                )}
                {report.resolutionNote && (
                  <p className="mt-2 rounded-lg bg-[#E8F5F2] px-3 py-2 text-[11px] text-[#05584F]">
                    <span className="font-bold">Resolution:</span>{" "}
                    {report.resolutionNote}
                  </p>
                )}
                <p className="mt-2 text-[10px] text-[#9AA5A0]">
                  Submitted {formatDate(report.createdAt)}
                  {report.resolvedAt
                    ? ` · Resolved ${formatDate(report.resolvedAt)}`
                    : ""}
                </p>
              </Card>
            ))
          )}
        </div>
      </div>
    </>
  );
}
