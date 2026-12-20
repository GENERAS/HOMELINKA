import Link from "next/link";

import {
  ageInHours,
  formatRelative,
  loadAssignments,
  moderationReasonLabel,
  moderationStatusLabel,
  moderationStatusTone,
  scopeLabel,
} from "@/lib/moderator";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, EmptyState, PageHeader, Stat } from "../ui";

export const metadata = { title: "My assignments" };

export default async function ModeratorAssignmentsPage() {
  const session = await getStaffSession();
  if (!session) return null;

  const assignments = await loadAssignments(session, 50);
  const oldestHours = assignments.reduce(
    (max, item) => Math.max(max, ageInHours(item.createdAtListing)),
    0,
  );

  return (
    <>
      <PageHeader
        eyebrow="My work"
        title="Assignments"
        description="Listings you have claimed. Finish each review or release it so another moderator can pick it up."
        actions={
          <span className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#5C6964]">
            {scopeLabel(session)}
          </span>
        }
      />

      <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat
            label="Active assignments"
            value={assignments.length}
            hint="Claimed reviews"
          />
          <Stat
            label="Oldest waiting"
            value={`${oldestHours}h`}
            hint="Since landlord submitted"
          />
          <Stat
            label="Review scope"
            value={assignments.length > 0 ? "Active" : "Clear"}
            hint="Your current workload"
          />
        </div>

        {assignments.length === 0 ? (
          <EmptyState
            title="No active assignments"
            description="Claim a listing from the review queue to build your assignment list."
            actionHref="/moderator/queue"
            actionLabel="Open review queue"
          />
        ) : (
          <div className="space-y-3">
            {assignments.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_1px_2px_rgba(38,51,47,0.04)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
                      {formatRelative(item.updatedAt)} · opened{" "}
                      {ageInHours(item.createdAtListing)}h ago
                    </p>
                    <Link
                      href={`/moderator/listings/${item.listingId}`}
                      className="mt-0.5 block truncate text-sm font-black text-[#26332F] hover:text-[#087E73]"
                    >
                      {item.listingTitle}
                    </Link>
                    <p className="truncate text-xs text-[#78847F]">
                      {[item.neighborhood, item.districtName]
                        .filter(Boolean)
                        .join(", ") || "Location not recorded"}{" "}
                      · {item.landlordName}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={moderationStatusTone(item.status)}>
                      {moderationStatusLabel(item.status)}
                    </Badge>
                    <Badge tone={moderationStatusTone(item.listingStatus)}>
                      Listing {moderationStatusLabel(item.listingStatus)}
                    </Badge>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#78847F]">
                  <span>
                    Reason:{" "}
                    <span className="font-semibold text-[#26332F]">
                      {moderationReasonLabel(item.reason)}
                    </span>
                  </span>
                  {item.notes && (
                    <span className="min-w-0 truncate">
                      Note:{" "}
                      <span className="text-[#5C6964]">{item.notes}</span>
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={`/moderator/listings/${item.listingId}`}
                    className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62]"
                  >
                    Continue review
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
