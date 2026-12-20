import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession } from "@/lib/staff-auth";
import {
  formatDate,
  formatRelative,
  loadSupportHistory,
  metadataValue,
  supportActionLabel,
} from "@/lib/support";

import { Badge, EmptyState, PageHeader } from "../ui";

function toneFor(action: string): "teal" | "coral" | "blue" | "amber" | "gray" {
  if (action === "support.status") return "teal";
  if (action === "support.priority") return "coral";
  if (action === "support.reply" || action === "support.internal_note") {
    return "blue";
  }
  if (action.includes("assign") || action.includes("claim")) return "amber";
  return "gray";
}

async function History() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/support/history");

  const rows = await loadSupportHistory(session, 160);

  return (
    <>
      <PageHeader
        eyebrow="Audit trail"
        title="Ticket history"
        description="Replies, assignments, priority changes, status changes, and resolutions are recorded here."
      />

      <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 lg:px-8">
        {rows.length === 0 ? (
          <EmptyState
            title="No support activity yet"
            description="Ticket actions will appear here as the team handles customer issues."
            actionHref="/support/queue"
            actionLabel="Open ticket queue"
          />
        ) : (
          <ol className="space-y-2">
            {rows.map((entry) => {
              const status = metadataValue(entry.metadata, "status");
              const priority = metadataValue(entry.metadata, "priority");
              const internal = metadataValue(entry.metadata, "internal");
              const content = (
                <div className="flex items-start gap-3 rounded-xl border border-[#E5EAE7] bg-white p-3 transition-colors hover:border-[#087E73]">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#087E73]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-bold text-[#26332F]">
                        {supportActionLabel(entry.action)}
                      </p>
                      <Badge tone={toneFor(entry.action)}>
                        {entry.action.replace("support.", "")}
                      </Badge>
                      {internal === "true" && <Badge tone="amber">Internal</Badge>}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#78847F]">
                      {entry.actor}
                      {entry.actorRole ? ` · ${entry.actorRole}` : ""}
                      {entry.entityId ? ` · Ticket ${entry.entityId.slice(0, 8)}` : ""}
                      {status ? ` · ${status.replaceAll("_", " ")}` : ""}
                      {priority ? ` · ${priority}` : ""}
                    </p>
                    {entry.reason && (
                      <p className="mt-1 text-[11px] leading-5 text-[#5C6964]">
                        {entry.reason}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] text-[#9AA5A0]">
                      {formatRelative(entry.createdAt)}
                    </p>
                    <p className="text-[10px] text-[#9AA5A0]">
                      {formatDate(entry.createdAt)}
                    </p>
                  </div>
                </div>
              );
              return (
                <li key={entry.id}>
                  {entry.entityType === "support_ticket" && entry.entityId ? (
                    <Link href={`/support/tickets/${entry.entityId}`}>
                      {content}
                    </Link>
                  ) : (
                    content
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </>
  );
}

export default function SupportHistoryPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <History />
    </Suspense>
  );
}
