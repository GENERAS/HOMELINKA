import { and, desc, eq, inArray, sql } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { db } from "@/db";
import {
  availabilityEvents,
  listingDrafts,
  listingMedia,
  listings,
  unlocks,
} from "@/db/schema";
import { getAccessibleListings } from "@/lib/landlord-auth";
import { landlordStatusLabel } from "@/lib/landlord";
import { optimizedCloudinaryUrl } from "@/lib/property-details";
import { displayPrice } from "@/lib/short-stay";
import { getSeekerPhone } from "@/lib/seeker-session";

import {
  Badge,
  Empty,
  Panel,
  StatStrip,
  formatDate,
  formatRwf,
  statusTone,
} from "@/components/landlord/ui";

const EVENT_LABELS: Record<string, string> = {
  availability_confirmed: "Availability confirmed",
  marked_rented: "Marked as rented",
  marked_vacant: "Marked as available",
  paused: "Listing paused",
  resumed: "Listing resumed",
  renewed: "Listing renewed",
};

type AttentionItem = {
  id: string;
  title: string;
  detail: string;
  count: number;
  href: string;
  tone: "danger" | "warning" | "info";
};

const ATTENTION_TONE: Record<AttentionItem["tone"], string> = {
  danger: "bg-red-50 text-red-700",
  warning: "bg-amber-50 text-amber-700",
  info: "bg-[#E8F5F2] text-[#05584F]",
};

const primaryLink =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62]";
const secondaryLink =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-[#D7DEDA] bg-white px-4 text-sm font-semibold text-[#26332F] hover:bg-[#F7F8F7]";

async function Overview() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");

  const { context, listingIds } = await getAccessibleListings(phone);
  if (!context) redirect("/landlord/onboarding");
  const isLandlord =
    context.roles.includes("landlord") ||
    context.roles.includes("representative") ||
    context.memberships.length > 0;
  if (!isLandlord) redirect("/landlord/onboarding");

  const rows =
    listingIds.length > 0
      ? await db
          .select({
            id: listings.id,
            title: listings.title,
            neighborhood: listings.neighborhood,
            districtName: listings.districtName,
            propertyType: listings.propertyType,
            status: listings.status,
            rentRwf: listings.rentRwf,
            accommodationMode: listings.accommodationMode,
            nightlyRateRwf: listings.nightlyRateRwf,
            viewCount: listings.viewCount,
            expiresAt: listings.expiresAt,
            moderationNote: listings.moderationNote,
            createdAt: listings.createdAt,
            propertyVerifiedAt: listings.propertyVerifiedAt,
            stale: sql<boolean>`${listings.status} = 'available' and ${listings.expiresAt} is not null and ${listings.expiresAt} <= now() + interval '7 days'`,
          })
          .from(listings)
          .where(inArray(listings.id, listingIds))
          .orderBy(desc(listings.createdAt))
      : [];

  const ids = rows.map((row) => row.id);
  const [draftRows, unlockRows, eventRows] = await Promise.all([
    db
      .select({
        id: listingDrafts.id,
        step: listingDrafts.step,
        updatedAt: listingDrafts.updatedAt,
        data: listingDrafts.data,
      })
      .from(listingDrafts)
      .where(eq(listingDrafts.userId, context.user.id))
      .orderBy(desc(listingDrafts.updatedAt))
      .limit(4),
    ids.length > 0
      ? db
          .select({
            amountRwf: unlocks.amountRwf,
            createdAt: unlocks.createdAt,
            recent: sql<boolean>`${unlocks.createdAt} >= now() - interval '7 days'`,
          })
          .from(unlocks)
          .where(
            and(
              inArray(unlocks.listingId, ids),
              eq(unlocks.status, "completed"),
            ),
          )
      : [],
    ids.length > 0
      ? db
          .select({
            id: availabilityEvents.id,
            listingId: availabilityEvents.listingId,
            event: availabilityEvents.event,
            createdAt: availabilityEvents.createdAt,
          })
          .from(availabilityEvents)
          .where(inArray(availabilityEvents.listingId, ids))
          .orderBy(desc(availabilityEvents.createdAt))
          .limit(6)
      : [],
  ]);

  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
  }
  const total = rows.length;
  const available = counts.get("available") ?? 0;
  const published = available + (counts.get("approved") ?? 0);
  const pending =
    (counts.get("pending") ?? 0) + (counts.get("under_review") ?? 0);
  const rented = counts.get("rented") ?? 0;

  const corrections = rows.filter(
    (row) => row.status === "requires_correction",
  );
  const rejected = rows.filter((row) => row.status === "rejected");
  const needsConfirmation = rows.filter(
    (row) => row.status === "confirmation_required",
  );
  const expired = rows.filter((row) => row.status === "expired");
  const expiring = rows.filter((row) => row.stale);
  const needsUpdateCount =
    corrections.length +
    rejected.length +
    needsConfirmation.length +
    expired.length +
    expiring.length;

  const attention: AttentionItem[] = [];
  if (corrections.length > 0) {
    attention.push({
      id: "corrections",
      title: "Listings need corrections",
      detail: "Moderation asked for changes before these can go live.",
      count: corrections.length,
      href: "/landlord/properties?status=requires_correction",
      tone: "danger",
    });
  }
  if (rejected.length > 0) {
    attention.push({
      id: "rejected",
      title: "Listings were rejected",
      detail: "Review the decision and resubmit or appeal.",
      count: rejected.length,
      href: "/landlord/properties?status=rejected",
      tone: "danger",
    });
  }
  if (needsConfirmation.length > 0) {
    attention.push({
      id: "confirmation",
      title: "Confirm availability",
      detail: "Confirm these listings are still vacant or mark them rented.",
      count: needsConfirmation.length,
      href: "/landlord/properties?status=confirmation_required",
      tone: "warning",
    });
  }
  if (expired.length > 0) {
    attention.push({
      id: "expired",
      title: "Listings expired",
      detail: "Renew expired listings so renters can find them again.",
      count: expired.length,
      href: "/landlord/properties?status=expired",
      tone: "warning",
    });
  }
  if (expiring.length > 0) {
    attention.push({
      id: "expiring",
      title: "Availability expires soon",
      detail: "Confirm these listings are still vacant before they expire.",
      count: expiring.length,
      href: "/landlord/properties?status=available",
      tone: "warning",
    });
  }
  if (draftRows.length > 0) {
    attention.push({
      id: "drafts",
      title: "Unfinished drafts",
      detail: "Continue where you left off before the details go stale.",
      count: draftRows.length,
      href:
        draftRows.length === 1
          ? `/landlord/properties/new?draft=${draftRows[0].id}`
          : "/landlord/properties/new",
      tone: "info",
    });
  }

  const totalViews = rows.reduce((sum, row) => sum + row.viewCount, 0);
  const unlockCount = unlockRows.length;
  const unlockRevenue = unlockRows.reduce(
    (sum, row) => sum + row.amountRwf,
    0,
  );
  const weeklyUnlocks = unlockRows.filter((row) => row.recent).length;
  const conversion =
    totalViews > 0
      ? Math.round((unlockCount / totalViews) * 1000) / 10
      : 0;

  const top = [...rows]
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, 4);
  const coverRows =
    top.length > 0
      ? await db
          .select({
            listingId: listingMedia.listingId,
            secureUrl: listingMedia.secureUrl,
          })
          .from(listingMedia)
          .where(
            inArray(
              listingMedia.listingId,
              top.map((row) => row.id),
            ),
          )
          .orderBy(listingMedia.sortOrder)
      : [];
  const covers = new Map<string, string>();
  for (const cover of coverRows) {
    if (!covers.has(cover.listingId)) {
      covers.set(cover.listingId, optimizedCloudinaryUrl(cover.secureUrl, { width: 480 }));
    }
  }

  const titleById = new Map(rows.map((row) => [row.id, row.title]));
  const organizationName =
    context.memberships.find((membership) => membership.role === "owner")
      ?.organizationName ??
    context.memberships[0]?.organizationName ??
    "Your portfolio";
  const firstName = context.user.fullName?.trim().split(/\s+/)[0];

  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">
            Overview
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
            Welcome back{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-0.5 text-xs text-[#78847F]">
            {organizationName} · {total} {total === 1 ? "property" : "properties"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/landlord/properties" className={secondaryLink}>
            Manage properties
          </Link>
          <Link href="/landlord/properties/new" className={primaryLink}>
            Add property
          </Link>
        </div>
      </div>

      <Panel
        title="Attention required"
        description="The most important fixes across your portfolio."
        action={
          attention.length > 0 ? (
            <span className="rounded-full bg-[#FDECEC] px-2 py-0.5 text-xs font-bold text-[#B42318]">
              {attention.reduce((sum, item) => sum + item.count, 0)} items
            </span>
          ) : undefined
        }
      >
        {attention.length === 0 ? (
          <Empty text="No urgent issues right now. Keep availability up to date so renters always see accurate listings." />
        ) : (
          <ul className="space-y-1.5">
            {attention.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#E5EAE7] px-3 py-2.5 hover:border-[#A9DCD3] hover:bg-[#FAFBFA]"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black ${ATTENTION_TONE[item.tone]}`}
                    >
                      {item.count}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#26332F]">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-[#78847F]">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-[#087E73]">
                    Review
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <StatStrip
        items={[
          {
            label: "Managed properties",
            value: total,
            hint: `${rented} rented`,
          },
          { label: "Published", value: published },
          { label: "Awaiting review", value: pending },
          { label: "Need updating", value: needsUpdateCount },
          {
            label: "Total views",
            value: totalViews.toLocaleString("en-US"),
          },
          {
            label: "Contact unlocks",
            value: unlockCount.toLocaleString("en-US"),
            hint: `${weeklyUnlocks} this week`,
          },
        ]}
      />

      <div className="flex flex-wrap gap-2">
        <Link href="/landlord/properties/new" className={primaryLink}>
          Add property
        </Link>
        <Link
          href="/landlord/properties?status=available"
          className={secondaryLink}
        >
          Update availability
        </Link>
        <Link href="/landlord/team" className={secondaryLink}>
          Invite representative
        </Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <Panel
          title="Property performance"
          description="How renters engage with your listings."
          action={
            <Link
              href="/landlord/analytics"
              className="text-xs font-bold text-[#087E73] hover:text-[#05584F]"
            >
              View performance
            </Link>
          }
        >
          <StatStrip
            items={[
              { label: "Total views", value: totalViews.toLocaleString("en-US") },
              { label: "Contact unlocks", value: unlockCount.toLocaleString("en-US") },
              { label: "Unlock revenue", value: formatRwf(unlockRevenue) },
              { label: "Unlock rate", value: `${conversion}%` },
            ]}
          />
          <p className="mt-2 text-xs text-[#9AA5A0]">
            {weeklyUnlocks} unlock{weeklyUnlocks === 1 ? "" : "s"} in the last 7
            days. Seeker identities stay private.
          </p>
        </Panel>

        <Panel
          title="Recent activity"
          description="Availability and status changes."
        >
          {eventRows.length === 0 ? (
            <Empty text="No activity yet. Changes to availability will appear here." />
          ) : (
            <ul className="space-y-2">
              {eventRows.map((event) => (
                <li
                  key={event.id}
                  className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] pb-2 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#26332F]">
                      {EVENT_LABELS[event.event] ??
                        event.event.replaceAll("_", " ")}
                    </p>
                    <p className="truncate text-xs text-[#78847F]">
                      {titleById.get(event.listingId) ?? "Listing"}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-[#9AA5A0]">
                    {formatDate(event.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title="My properties"
        description="Your most viewed listings."
        action={
          <Link
            href="/landlord/properties"
            className="text-xs font-bold text-[#087E73] hover:text-[#05584F]"
          >
            View all
          </Link>
        }
      >
        {top.length === 0 ? (
          <Empty
            text="You have not added a property yet. Publish your first listing to start receiving renters."
            action={
              <Link href="/landlord/properties/new" className={primaryLink}>
                Add property
              </Link>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {top.map((row) => {
              const cover = covers.get(row.id);
              return (
                <Link
                  key={row.id}
                  href={`/landlord/properties/${row.id}`}
                  className="group overflow-hidden rounded-xl border border-[#E5EAE7] bg-white hover:border-[#A9DCD3]"
                >
                  <div className="relative aspect-[16/10] bg-[#EEF2EF]">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#9AA5A0]">
                        No photo yet
                      </div>
                    )}
                    <span className="absolute left-2 top-2">
                      <Badge
                        label={landlordStatusLabel(row.status)}
                        tone={statusTone(row.status)}
                      />
                    </span>
                  </div>
                  <div className="space-y-0.5 p-3">
                    <p className="line-clamp-1 text-sm font-black text-[#26332F] group-hover:text-[#05584F]">
                      {row.title}
                    </p>
                    <p className="truncate text-xs text-[#78847F]">
                      {row.neighborhood}
                      {row.districtName ? `, ${row.districtName}` : ""}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <p className="flex flex-wrap items-center gap-1 text-xs font-bold text-[#05584F]">
                        {formatRwf(displayPrice(row, row.accommodationMode === "short_stay" ? "short_stay" : "long_term").amount)}
                        <span className="font-normal text-[#78847F]">/{displayPrice(row, row.accommodationMode === "short_stay" ? "short_stay" : "long_term").unit}</span>
                        <AccommodationBadge mode={row.accommodationMode} />
                      </p>
                      <p className="text-xs text-[#9AA5A0]">
                        {row.viewCount.toLocaleString("en-US")} views
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Panel>

      {draftRows.length > 0 && (
        <Panel
          title="Saved drafts"
          description="Continue a listing you started earlier."
        >
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {draftRows.map((draft) => {
              let title = "Untitled draft";
              try {
                const parsed = JSON.parse(draft.data) as { title?: string };
                if (parsed.title) title = parsed.title;
              } catch {
                // ignore malformed draft summary
              }
              return (
                <Link
                  key={draft.id}
                  href={`/landlord/properties/new?draft=${draft.id}`}
                  className="rounded-lg border border-[#E5EAE7] p-3 hover:border-[#A9DCD3] hover:bg-[#FAFBFA]"
                >
                  <p className="truncate text-xs font-black text-[#26332F]">
                    {title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#78847F]">
                    Step {draft.step} · saved {formatDate(draft.updatedAt, true)}
                  </p>
                </Link>
              );
            })}
          </div>
        </Panel>
      )}
    </main>
  );
}

export default function LandlordPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, index) => (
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
      <Overview />
    </Suspense>
  );
}
