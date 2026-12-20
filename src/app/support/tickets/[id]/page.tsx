import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession } from "@/lib/staff-auth";
import {
  formatDate,
  formatRelative,
  formatRwf,
  isSlaOverdue,
  loadSupportMessages,
  loadSupportStaff,
  loadSupportTicket,
  loadTicketAudit,
  normalizeSupportStatus,
  slaLabel,
  supportActionLabel,
  supportCategoryLabel,
  supportPermissions,
  supportPriorityLabel,
  supportPriorityTone,
  supportReference,
  supportStatusLabel,
  supportStatusTone,
} from "@/lib/support";

import { Badge, Card, PageHeader, Stat } from "../../ui";
import { SupportTicketActions } from "../../support-actions";

function EvidenceItem({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "coral" | "teal";
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] py-2 last:border-0">
      <span className="text-[11px] text-[#78847F]">{label}</span>
      <span
        className={
          "text-right text-[11px] font-semibold " +
          (tone === "coral"
            ? "text-[#B83824]"
            : tone === "teal"
              ? "text-[#087E73]"
              : "text-[#26332F]")
        }
      >
        {value}
      </span>
    </div>
  );
}

function messageTone(
  authorType: string,
  internal: boolean,
): string {
  if (internal) return "border-[#F0D9A8] bg-[#FFF9EC]";
  if (authorType === "staff") return "border-[#D7E8E3] bg-[#F0F8F6]";
  return "border-[#E5EAE7] bg-white";
}

async function TicketDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/support");

  const { id } = await params;
  const row = await loadSupportTicket(session, id);
  if (!row) notFound();

  const [messages, audit, staffOptions] = await Promise.all([
    loadSupportMessages(row.id),
    loadTicketAudit(row.id, 40),
    loadSupportStaff(),
  ]);
  const permissions = supportPermissions(session);
  const status = normalizeSupportStatus(row.status);
  const final = ["resolved", "closed"].includes(status);
  const assignedToMe = row.assignedStaffId
    ? row.assignedStaffId === session.staffId
    : Boolean(session.isBootstrap && status === "in_progress");
  const assignedToOther = Boolean(
    row.assignedStaffId && row.assignedStaffId !== session.staffId,
  );
  const overdue = isSlaOverdue(row.slaDueAt, status);
  const requester = row.userName ?? row.requesterPhone;

  return (
    <>
      <PageHeader
        eyebrow={`${supportReference(row.ticketNumber)} · ${supportCategoryLabel(row.category)}`}
        title={row.subject}
        description={`Opened ${formatDate(row.createdAt, true)} · Updated ${formatRelative(row.updatedAt)}.`}
        actions={
          <>
            {row.listingId && (
              <Link
                href={`/listings/${row.listingId}`}
                className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
              >
                Open listing
              </Link>
            )}
            <Link
              href="/support/queue"
              className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62]"
            >
              Back to queue
            </Link>
          </>
        }
      />

      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            label="Status"
            value={supportStatusLabel(status)}
            hint={final ? "Closed workflow" : "Active ticket"}
          />
          <Stat
            label="Priority"
            value={supportPriorityLabel(row.priority)}
            hint={overdue ? "SLA overdue" : "Within SLA"}
          />
          <Stat
            label="Assigned"
            value={row.assignedName ?? (assignedToMe ? "You" : "Unassigned")}
            hint={assignedToOther ? "Another agent" : "Support owner"}
          />
          <Stat
            label="SLA"
            value={slaLabel(row.slaDueAt)}
            hint={row.slaDueAt ? formatDate(row.slaDueAt, true) : "No due time"}
          />
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-black text-[#26332F]">Requester report</h2>
                  <p className="text-[11px] text-[#78847F]">
                    {requester}
                    {row.userPhone && row.userPhone !== requester
                      ? ` · ${row.userPhone}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone={supportStatusTone(status)}>
                    {supportStatusLabel(status)}
                  </Badge>
                  <Badge tone={supportPriorityTone(row.priority)}>
                    {supportPriorityLabel(row.priority)}
                  </Badge>
                  {overdue && <Badge tone="coral">Overdue</Badge>}
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#5C6964]">
                {row.description}
              </p>
              {row.resolution && (
                <div className="mt-3 rounded-xl border border-[#D7E8E3] bg-[#F0F8F6] p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#087E73]">
                    Resolution
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-[11px] leading-5 text-[#05584F]">
                    {row.resolution}
                  </p>
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black text-[#26332F]">Conversation</h2>
                <span className="text-[10px] text-[#9AA5A0]">
                  {messages.length} message{messages.length === 1 ? "" : "s"}
                </span>
              </div>
              {messages.length === 0 ? (
                <p className="mt-2 text-[11px] text-[#78847F]">
                  No message thread recorded. Use the reply box to contact the
                  requester.
                </p>
              ) : (
                <ol className="mt-3 space-y-3">
                  {messages.map((entry) => {
                    const staff = entry.authorType === "staff";
                    return (
                      <li
                        key={entry.id}
                        className={
                          "rounded-xl border p-3 " +
                          messageTone(entry.authorType, entry.isInternal)
                        }
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-[#26332F]">
                              {staff
                                ? entry.isInternal
                                  ? "Internal note"
                                  : "Support team"
                                : requester}
                            </span>
                            {entry.isInternal && (
                              <Badge tone="amber">Not sent</Badge>
                            )}
                          </div>
                          <span className="text-[10px] text-[#9AA5A0]">
                            {formatDate(entry.createdAt, true)}
                          </span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-[11px] leading-5 text-[#5C6964]">
                          {entry.body}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Record</h2>
              <div className="mt-2">
                <EvidenceItem label="Ticket" value={row.ticketNumber} />
                <EvidenceItem label="Category" value={supportCategoryLabel(row.category)} />
                <EvidenceItem label="Requester" value={requester} />
                <EvidenceItem label="Requester phone" value={row.requesterPhone} />
                {row.userEmail && <EvidenceItem label="Email" value={row.userEmail} />}
                {row.listingTitle && (
                  <>
                    <EvidenceItem label="Listing" value={row.listingTitle} />
                    <EvidenceItem
                      label="Listing status"
                      value={row.listingStatus ?? "Unknown"}
                    />
                    <EvidenceItem
                      label="Rent"
                      value={row.listingRent != null ? formatRwf(row.listingRent) : "Not set"}
                    />
                    <EvidenceItem
                      label="Location"
                      value={
                        [
                          row.listingNeighborhood,
                          row.listingSectorName,
                          row.listingDistrictName,
                          row.listingProvinceName,
                        ]
                          .filter(Boolean)
                          .join(", ") || "Not provided"
                      }
                    />
                    <EvidenceItem
                      label="Landlord"
                      value={row.listingLandlordName ?? row.userName ?? "Not set"}
                    />
                    <EvidenceItem
                      label="Landlord phone"
                      value={row.listingLandlordPhone ?? row.userPhone ?? "Not set"}
                    />
                    {row.organizationName && (
                      <EvidenceItem label="Organization" value={row.organizationName} />
                    )}
                  </>
                )}
              </div>
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Ticket activity</h2>
              {audit.length === 0 ? (
                <p className="mt-2 text-[11px] text-[#78847F]">
                  No audit entries recorded for this ticket yet.
                </p>
              ) : (
                <ol className="mt-2 space-y-3">
                  {audit.map((entry) => (
                    <li key={entry.id} className="flex gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087E73]" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#26332F]">
                          {supportActionLabel(entry.action)}
                        </p>
                        <p className="text-[10px] text-[#9AA5A0]">
                          {entry.actor} · {formatDate(entry.createdAt, true)}
                        </p>
                        {entry.reason && (
                          <p className="mt-0.5 text-[11px] leading-5 text-[#5C6964]">
                            {entry.reason}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>

          <aside className="space-y-4">
            <Card className="lg:sticky lg:top-4">
              <h2 className="text-sm font-black text-[#26332F]">Handle ticket</h2>
              <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
                {final
                  ? "This ticket is closed. Reopen it if the requester follows up."
                  : assignedToOther
                    ? "Another agent owns this ticket. Coordinate before changing the status."
                    : "Claim, reply, request information, or resolve the ticket."}
              </p>
              <div className="mt-3">
                <SupportTicketActions
                  ticketId={row.id}
                  status={status}
                  priority={row.priority}
                  assignedToMe={assignedToMe}
                  assignedToOther={assignedToOther}
                  assignedName={row.assignedName}
                  assignedStaffId={row.assignedStaffId}
                  staffOptions={staffOptions}
                  canReply={permissions.canReply}
                  canAssign={permissions.canAssign}
                  canResolve={permissions.canResolve}
                />
              </div>
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Timeline</h2>
              <div className="mt-2">
                <EvidenceItem label="Opened" value={formatDate(row.createdAt, true)} />
                <EvidenceItem
                  label="Last update"
                  value={formatDate(row.updatedAt, true)}
                />
                <EvidenceItem
                  label="SLA due"
                  value={formatDate(row.slaDueAt, true)}
                  tone={overdue ? "coral" : undefined}
                />
                {row.closedAt && (
                  <EvidenceItem
                    label="Closed"
                    value={formatDate(row.closedAt, true)}
                    tone="teal"
                  />
                )}
              </div>
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Reminder</h2>
              <p className="mt-1.5 text-[11px] leading-5 text-[#5C6964]">
                Internal notes stay inside the support team. Replies and status
                changes notify the requester and are written to the audit trail.
              </p>
              <Link
                href="/support/guidelines"
                className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
              >
                Review support playbook
              </Link>
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}

export default function SupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <TicketDetail params={params} />
    </Suspense>
  );
}
