import Link from "next/link";

import {
  formatDate,
  formatRelative,
  loadModerationHistory,
  metadataValue,
  moderationActionLabel,
  startOfToday,
  scopeLabel,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, EmptyState, FilterLink, PageHeader, Stat } from "../ui";

export const metadata = { title: "Decision history" };

const VIEWS = [
  { key: "all", label: "All activity", href: "/moderator/history" },
  {
    key: "decisions",
    label: "Decisions",
    href: "/moderator/history?view=decisions",
  },
  {
    key: "reports",
    label: "Report actions",
    href: "/moderator/history?view=reports",
  },
  {
    key: "reviews",
    label: "Review activity",
    href: "/moderator/history?view=reviews",
  },
];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ModeratorHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getStaffSession();
  if (!session) return null;

  const params = await searchParams;
  const view = first(params.view) ?? "all";
  const rows = await loadModerationHistory(session, 120);
  const today = startOfToday().getTime();

  const filtered = rows.filter((row) => {
    if (view === "decisions") {
      return row.action.startsWith("listing.") || row.action === "moderation.decide";
    }
    if (view === "reports") return row.action.startsWith("report.");
    if (view === "reviews") return row.action.startsWith("moderation.");
    return true;
  });

  const todayCount = filtered.filter(
    (row) => row.createdAt.getTime() >= today,
  ).length;
  const people = new Set(filtered.map((row) => row.actor)).size;

  return (
    <>
      <PageHeader
        eyebrow="Moderation audit"
        title="Decision history"
        description="A record of listing decisions and report actions in your area. Every decision is attributed and timestamped."
        actions={
          <span className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964]">
            {scopeLabel(session)}
          </span>
        }
      />

      <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2">
          {VIEWS.map((tab) => (
            <FilterLink
              key={tab.key}
              href={tab.href}
              active={view === tab.key}
            >
              {tab.label}
            </FilterLink>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Stat label="Actions" value={filtered.length} hint="In this view" />
          <Stat label="Today" value={todayCount} hint="Recorded since midnight" />
          <Stat label="Staff involved" value={people} hint="Unique actors" />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No activity yet"
            description="Listing decisions and report actions in your scope will be recorded here."
            actionHref="/moderator/queue"
            actionLabel="Open review queue"
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white">
            <ul className="divide-y divide-[#F1F4F2]">
              {filtered.map((row) => {
                const note = metadataValue(row.metadata, "note");
                const reason = metadataValue(row.metadata, "reason");
                return (
                  <li key={row.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs font-bold text-[#26332F]">
                            {moderationActionLabel(row.action)}
                          </p>
                          <Badge tone="gray">{row.actorRole ?? "staff"}</Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#78847F]">
                          {row.actor} · {formatRelative(row.createdAt)}
                        </p>
                      </div>
                      <span className="text-[10px] text-[#9AA5A0]">
                        {formatDate(row.createdAt, true)}
                      </span>
                    </div>
                    {(reason || note) && (
                      <p className="mt-2 rounded-lg bg-[#F7F8F7] px-3 py-2 text-[11px] leading-5 text-[#5C6964]">
                        {reason && (
                          <span className="font-semibold capitalize">
                            {reason.replaceAll("_", " ")}
                          </span>
                        )}
                        {reason && note ? " · " : ""}
                        {note}
                      </p>
                    )}
                    {row.entityType === "listing" && row.entityId && (
                      <Link
                        href={`/moderator/listings/${row.entityId}`}
                        className="mt-2 inline-flex text-[11px] font-bold text-[#087E73] hover:underline"
                      >
                        View listing
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
