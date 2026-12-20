import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import {
  listings,
  renterActivities,
  savedProperties,
  unlocks,
} from "@/db/schema";
import { getSeekerPhone } from "@/lib/seeker-session";

import { PageHeader } from "../ui";
import {
  ActivityManager,
  type ActivityItem,
  type Candidate,
} from "./activity-manager";

export const metadata = { title: "My rental activity" };

export default async function RentalActivityPage() {
  const phone = await getSeekerPhone();
  if (!phone) return null;

  const [activities, saved, unlockedIds] = await Promise.all([
    db.query.renterActivities.findMany({
      where: eq(renterActivities.seekerPhone, phone),
      orderBy: [desc(renterActivities.updatedAt)],
      with: { events: true },
    }),
    db.query.savedProperties.findMany({
      where: and(
        eq(savedProperties.seekerPhone, phone),
      ),
      columns: { listingId: true, titleSnapshot: true },
    }),
    db
      .select({ listingId: unlocks.listingId, title: listings.title })
      .from(unlocks)
      .innerJoin(listings, eq(unlocks.listingId, listings.id))
      .where(
        and(eq(unlocks.seekerPhone, phone), eq(unlocks.status, "completed")),
      ),
  ]);

  const candidates: Candidate[] = [];
  const seen = new Set<string>();
  for (const item of saved) {
    if (item.listingId && !seen.has(item.listingId)) {
      seen.add(item.listingId);
      candidates.push({ id: item.listingId, title: item.titleSnapshot });
    }
  }
  for (const item of unlockedIds) {
    if (!seen.has(item.listingId)) {
      seen.add(item.listingId);
      candidates.push({ id: item.listingId, title: item.title });
    }
  }

  const items: ActivityItem[] = activities.map((activity) => ({
    id: activity.id,
    listingId: activity.listingId,
    title: activity.titleSnapshot,
    stage: activity.stage,
    note: activity.note,
    viewingAt: activity.viewingAt?.toISOString() ?? null,
    reminderAt: activity.reminderAt?.toISOString() ?? null,
    decision: activity.decision,
    updatedAt: activity.updatedAt.toISOString(),
    events: [...activity.events]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((event) => ({
        id: event.id,
        stage: event.stage,
        note: event.note,
        createdAt: event.createdAt.toISOString(),
      })),
  }));

  const counts = activityCounts(items);

  return (
    <>
      <PageHeader
        eyebrow="My rental journey"
        title="My rental activity"
        description="Move each home from interest to viewing, application and decision. Notes and history stay private to you."
        actions={
          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold text-[#5C6964]">
            <span className="rounded-full bg-white px-2.5 py-1">
              {items.length} tracked
            </span>
            <span className="rounded-full bg-white px-2.5 py-1">
              {counts.viewing} viewing{counts.viewing === 1 ? "" : "s"}
            </span>
            <span className="rounded-full bg-white px-2.5 py-1">
              {counts.applied} applied
            </span>
          </div>
        }
      />
      <div className="px-4 py-5 sm:px-6 lg:px-8">
        <ActivityManager items={items} candidates={candidates} />
      </div>
    </>
  );
}

function activityCounts(items: ActivityItem[]) {
  return {
    viewing: items.filter((item) =>
      ["viewing_scheduled", "viewed"].includes(item.stage),
    ).length,
    applied: items.filter((item) =>
      ["applied", "negotiating"].includes(item.stage),
    ).length,
  };
}
