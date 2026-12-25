import { and, count, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";

import { ListingCard } from "@/components/listing-card";
import { db } from "@/db";
import {
  notifications,
  renterActivities,
  renterListingViews,
  savedProperties,
  seekers,
  savedSearches,
  unlocks,
} from "@/db/schema";
import { findPublicListings } from "@/lib/listing-queries";
import { getBrowsingMode, marketFilter } from "@/lib/market";
import {
  activityStageLabel,
  formatDate,
  formatRelative,
  formatRwf,
  renterFirstName,
} from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Badge, Card, EmptyState, PageHeader, Stat } from "./ui";

export const metadata = { title: "Renter overview" };

function n(row: { n: number }[] | undefined) {
  return Number(row?.[0]?.n ?? 0);
}

export default async function RenterOverviewPage() {
  const phone = await getSeekerPhone();
  if (!phone) return null;

  const now = new Date();
  const [seeker, savedCount, unlockCount, searchCount, unreadCount, activities, saved, views, recommended] =
    await Promise.all([
      db.query.seekers.findFirst({
        where: eq(seekers.phoneNumber, phone),
        columns: { fullName: true },
      }),
      db
        .select({ n: count() })
        .from(savedProperties)
        .where(eq(savedProperties.seekerPhone, phone)),
      db
        .select({ n: count() })
        .from(unlocks)
        .where(
          and(
            eq(unlocks.seekerPhone, phone),
            eq(unlocks.status, "completed"),
          ),
        ),
      db
        .select({ n: count() })
        .from(savedSearches)
        .where(eq(savedSearches.seekerPhone, phone)),
      db
        .select({ n: count() })
        .from(notifications)
        .where(
          and(
            eq(notifications.phoneNumber, phone),
            isNull(notifications.readAt),
          ),
        ),
      db.query.renterActivities.findMany({
        where: eq(renterActivities.seekerPhone, phone),
        orderBy: [desc(renterActivities.updatedAt)],
        limit: 4,
      }),
      db.query.savedProperties.findMany({
        where: eq(savedProperties.seekerPhone, phone),
        orderBy: [desc(savedProperties.createdAt)],
        limit: 3,
      }),
      db.query.renterListingViews.findMany({
        where: eq(renterListingViews.seekerPhone, phone),
        orderBy: [desc(renterListingViews.viewedAt)],
        limit: 3,
      }),
      findPublicListings([marketFilter(await getBrowsingMode())], 3),
    ]);

  const upcoming = activities.filter(
    (activity) =>
      ["viewing_scheduled", "contacted", "negotiating"].includes(
        activity.stage,
      ) && (!activity.viewingAt || activity.viewingAt >= now),
  );
  const name = seeker?.fullName ? renterFirstName(seeker.fullName, phone) : "there";

  return (
    <>
      <PageHeader
        eyebrow="Renter dashboard"
        title={`Welcome back, ${name}`}
        description="Keep track of the homes you like, your contact unlocks and the next step in your rental search."
        actions={
          <Link
            href="/renter/find"
            className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
          >
            Find properties
          </Link>
        }
      />

      <div className="space-y-6 px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label="Saved homes"
            value={n(savedCount)}
            hint="Rooms you want to revisit"
            href="/renter/saved"
          />
          <Stat
            label="Contact unlocks"
            value={n(unlockCount)}
            hint="Landlord contacts you opened"
            href="/renter/unlocks"
          />
          <Stat
            label="Active searches"
            value={n(searchCount)}
            hint="Saved with optional alerts"
            href="/renter/searches"
          />
          <Stat
            label="Unread alerts"
            value={n(unreadCount)}
            hint="New matches and updates"
            href="/renter/notifications"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <section className="space-y-3 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#26332F]">
                Recommended for you
              </h2>
              <Link
                href="/renter/find"
                className="text-xs font-bold text-[#087E73] hover:underline"
              >
                See all
              </Link>
            </div>
            {recommended.length === 0 ? (
              <EmptyState
                title="No live homes yet"
                description="New listings appear here as soon as landlords publish them."
                actionHref="/renter/find"
                actionLabel="Open property search"
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {recommended.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </section>

          <div className="space-y-4">
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#26332F]">
                  Rental journey
                </h2>
                <Link
                  href="/renter/activity"
                  className="text-xs font-bold text-[#087E73] hover:underline"
                >
                  Manage
                </Link>
              </div>
              {activities.length === 0 ? (
                <p className="mt-3 text-sm text-[#78847F]">
                  Add a home to your journey to track viewings and decisions.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {activities.map((activity) => (
                    <li key={activity.id} className="border-t border-[#F1F4F2] pt-3 first:border-0 first:pt-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-xs font-bold text-[#26332F]">
                          {activity.titleSnapshot}
                        </p>
                        <Badge tone="teal">
                          {activityStageLabel(activity.stage)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[#78847F]">
                        Updated {formatRelative(activity.updatedAt)}
                      </p>
                      {activity.viewingAt && (
                        <p className="mt-0.5 text-xs font-semibold text-[#26332F]">
                          Viewing {formatDate(activity.viewingAt)}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#26332F]">
                  Upcoming viewings
                </h2>
                <Link
                  href="/renter/activity"
                  className="text-xs font-bold text-[#087E73] hover:underline"
                >
                  View
                </Link>
              </div>
              {upcoming.length === 0 ? (
                <p className="mt-3 text-sm text-[#78847F]">
                  No viewings scheduled yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {upcoming.map((activity) => (
                    <li key={activity.id} className="text-xs">
                      <p className="font-bold text-[#26332F]">
                        {activity.titleSnapshot}
                      </p>
                      <p className="text-[#78847F]">
                        {activity.viewingAt
                          ? formatDate(activity.viewingAt)
                          : "Awaiting a date"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#26332F]">
                Recently saved
              </h2>
              <Link
                href="/renter/saved"
                className="text-xs font-bold text-[#087E73] hover:underline"
              >
                All saved
              </Link>
            </div>
            {saved.length === 0 ? (
              <p className="mt-3 text-sm text-[#78847F]">
                Tap the heart on a listing to keep it here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#F1F4F2]">
                {saved.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={item.listingId ? `/listings/${item.listingId}` : "/renter/saved"}
                        className="block truncate text-xs font-bold text-[#26332F] hover:text-[#087E73]"
                      >
                        {item.titleSnapshot}
                      </Link>
                      <p className="truncate text-xs text-[#78847F]">
                        {item.areaSnapshot ?? "Area not recorded"} ·{" "}
                        {formatRwf(item.rentSnapshot)}
                      </p>
                    </div>
                    <span className="text-xs text-[#9AA5A0]">
                      {formatRelative(item.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#26332F]">
                Recently viewed
              </h2>
              <Link
                href="/renter/searches"
                className="text-xs font-bold text-[#087E73] hover:underline"
              >
                Search history
              </Link>
            </div>
            {views.length === 0 ? (
              <p className="mt-3 text-sm text-[#78847F]">
                Homes you open are listed here so you can pick up where you left off.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#F1F4F2]">
                {views.map((view) => (
                  <li key={view.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={view.listingId ? `/listings/${view.listingId}` : "/renter/find"}
                        className="block truncate text-xs font-bold text-[#26332F] hover:text-[#087E73]"
                      >
                        {view.titleSnapshot}
                      </Link>
                      <p className="truncate text-xs text-[#78847F]">
                        {view.areaSnapshot ?? "Area not recorded"} ·{" "}
                        {formatRwf(view.rentSnapshot)}
                      </p>
                    </div>
                    <span className="text-xs text-[#9AA5A0]">
                      {formatRelative(view.viewedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
