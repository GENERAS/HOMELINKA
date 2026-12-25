import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { db } from "@/db";
import { listings, reports, unlocks } from "@/db/schema";
import { getPermittedListings } from "@/lib/landlord-auth";
import { landlordStatusLabel } from "@/lib/landlord";
import { getSeekerPhone } from "@/lib/seeker-session";

import {
  Empty,
  Panel,
  StatStrip,
  formatDate,
  formatRwf,
} from "@/components/landlord/ui";

async function AnalyticsPage() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const { context, listingIds: allowedIds } = await getPermittedListings(
    phone,
    "analytics.view",
  );
  if (!context) redirect("/landlord/onboarding");

  const listingRows =
    allowedIds.length > 0
      ? await db
          .select({
            id: listings.id,
            title: listings.title,
            status: listings.status,
            rentRwf: listings.rentRwf,
            accommodationMode: listings.accommodationMode,
            viewCount: listings.viewCount,
            createdAt: listings.createdAt,
          })
          .from(listings)
          .where(inArray(listings.id, allowedIds))
          .orderBy(desc(listings.viewCount))
      : [];
  const unlockRows =
    allowedIds.length > 0
      ? await db
          .select({
            listingId: unlocks.listingId,
            amountRwf: unlocks.amountRwf,
            createdAt: unlocks.createdAt,
          })
          .from(unlocks)
          .where(
            and(
              inArray(unlocks.listingId, allowedIds),
              eq(unlocks.status, "completed"),
            ),
          )
      : [];
  const trendRows =
    allowedIds.length > 0
      ? await db
          .select({
            day: sql<string>`to_char(date_trunc('day', ${unlocks.createdAt}), 'YYYY-MM-DD')`,
            total: count(),
          })
          .from(unlocks)
          .where(
            and(
              inArray(unlocks.listingId, allowedIds),
              eq(unlocks.status, "completed"),
              sql`${unlocks.createdAt} >= now() - interval '30 days'`,
            ),
          )
          .groupBy(sql`date_trunc('day', ${unlocks.createdAt})`)
          .orderBy(sql`date_trunc('day', ${unlocks.createdAt})`)
      : [];
  const reportRows =
    allowedIds.length > 0
      ? await db
          .select({
            listingId: reports.listingId,
            adminStatus: reports.adminStatus,
          })
          .from(reports)
          .where(inArray(reports.listingId, allowedIds))
      : [];

  const unlockStats = new Map<string, { count: number; revenue: number }>();
  for (const row of unlockRows) {
    const current = unlockStats.get(row.listingId) ?? {
      count: 0,
      revenue: 0,
    };
    current.count += 1;
    current.revenue += row.amountRwf;
    unlockStats.set(row.listingId, current);
  }
  const reportStats = new Map<string, { total: number; open: number }>();
  for (const row of reportRows) {
    const current = reportStats.get(row.listingId) ?? { total: 0, open: 0 };
    current.total += 1;
    if (row.adminStatus === "open") current.open += 1;
    reportStats.set(row.listingId, current);
  }

  const totalViews = listingRows.reduce((sum, row) => sum + row.viewCount, 0);
  const totalUnlocks = unlockRows.length;
  const totalRevenue = unlockRows.reduce((sum, row) => sum + row.amountRwf, 0);
  const openReports = reportRows.filter(
    (row) => row.adminStatus === "open",
  ).length;
  const maxTrend = Math.max(1, ...trendRows.map((row) => Number(row.total)));
  const mostViewed = listingRows.slice(0, 3);
  const leastViewed = [...listingRows]
    .sort((a, b) => a.viewCount - b.viewCount)
    .slice(0, 3);

  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">
            Performance
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
            Portfolio performance
          </h1>
          <p className="mt-0.5 max-w-2xl text-xs text-[#78847F]">
            Views, completed contact unlocks, and reports for listings you can
            access. Seeker identities are never shown here.
          </p>
        </div>
        <Link
          href="/landlord/unlocks"
          className="text-xs font-bold text-[#087E73] hover:text-[#05584F]"
        >
          Contact unlocks
        </Link>
      </div>

      {allowedIds.length === 0 ? (
        <Empty
          text="No listings or analytics permission yet."
          action={
            <Link
              href="/landlord/properties/new"
              className="inline-flex min-h-10 items-center rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62]"
            >
              Add property
            </Link>
          }
        />
      ) : (
        <>
          <StatStrip
            items={[
              { label: "Total views", value: totalViews.toLocaleString("en-US") },
              {
                label: "Contact unlocks",
                value: totalUnlocks.toLocaleString("en-US"),
              },
              { label: "Unlock revenue", value: formatRwf(totalRevenue) },
              { label: "Open reports", value: openReports.toLocaleString("en-US") },
            ]}
          />

          <div className="grid gap-3 lg:grid-cols-2">
            <Panel
              title="Unlock trend"
              description="Completed contact unlocks in the last 30 days."
            >
              {trendRows.length === 0 ? (
                <Empty text="No contact unlocks in the last 30 days." />
              ) : (
                <ul className="space-y-1.5">
                  {trendRows.map((row) => (
                    <li key={row.day} className="flex items-center gap-2">
                      <span className="w-20 shrink-0 text-xs text-[#78847F]">
                        {formatDate(row.day)}
                      </span>
                      <div className="h-4 flex-1 overflow-hidden rounded bg-[#EEF2EF]">
                        <div
                          className="h-full rounded bg-[#087E73]"
                          style={{
                            width: `${Math.max(
                              4,
                              Math.round((Number(row.total) / maxTrend) * 100),
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="w-6 text-right text-xs font-semibold tabular-nums text-[#26332F]">
                        {row.total}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              title="Views by property"
              description="Your most and least viewed listings."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#9AA5A0]">
                    Most viewed
                  </p>
                  <ul className="mt-1.5 space-y-1.5">
                    {mostViewed.map((row) => (
                      <li key={row.id}>
                        <Link
                          href={`/landlord/properties/${row.id}`}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate font-semibold text-[#26332F]">
                            {row.title}
                          </span>
                          <span className="shrink-0 tabular-nums text-[#78847F]">
                            {row.viewCount.toLocaleString("en-US")}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#9AA5A0]">
                    Least viewed
                  </p>
                  <ul className="mt-1.5 space-y-1.5">
                    {leastViewed.map((row) => (
                      <li key={row.id}>
                        <Link
                          href={`/landlord/properties/${row.id}`}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate font-semibold text-[#26332F]">
                            {row.title}
                          </span>
                          <span className="shrink-0 tabular-nums text-[#78847F]">
                            {row.viewCount.toLocaleString("en-US")}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Panel>
          </div>

          <Panel
            title="Listing performance"
            description="Sorted by total views."
          >
            {listingRows.length === 0 ? (
              <Empty text="No listings to analyse yet." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-[#E5EAE7] text-xs uppercase tracking-wide text-[#9AA5A0]">
                    <tr>
                      <th className="py-2.5 pr-4 font-bold">Listing</th>
                      <th className="px-4 py-2.5 font-bold">Status</th>
                      <th className="px-4 py-2.5 font-bold">Rent</th>
                      <th className="px-4 py-2.5 font-bold">Views</th>
                      <th className="px-4 py-2.5 font-bold">Unlocks</th>
                      <th className="px-4 py-2.5 font-bold">Revenue</th>
                      <th className="px-4 py-2.5 font-bold">Reports</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listingRows.map((row) => {
                      const unlock = unlockStats.get(row.id) ?? {
                        count: 0,
                        revenue: 0,
                      };
                      const report = reportStats.get(row.id) ?? {
                        total: 0,
                        open: 0,
                      };
                      return (
                        <tr
                          key={row.id}
                          className="border-b border-[#F1F4F2] last:border-0"
                        >
                          <td className="py-2.5 pr-4">
                            <Link
                              href={`/landlord/properties/${row.id}`}
                              className="font-bold text-[#26332F] hover:text-[#05584F]"
                            >
                              {row.title}
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-[#78847F]">
                            {landlordStatusLabel(row.status)}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-[#78847F]">
                            <span className="flex flex-wrap items-center gap-1">
                              {formatRwf(row.rentRwf)}
                              <AccommodationBadge mode={row.accommodationMode} />
                            </span>
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-[#26332F]">
                            {row.viewCount.toLocaleString("en-US")}
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-[#26332F]">
                            {unlock.count.toLocaleString("en-US")}
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-[#26332F]">
                            {formatRwf(unlock.revenue)}
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-[#26332F]">
                            {report.total}
                            {report.open > 0 && (
                              <span className="ml-1 text-xs font-bold text-[#B42318]">
                                ({report.open} open)
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </main>
  );
}

export default function LandlordAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-20 animate-pulse rounded-xl bg-[#E5EAE7]"
              />
            ))}
          </div>
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <AnalyticsPage />
    </Suspense>
  );
}
