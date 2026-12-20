import Link from "next/link";

import {
  formatRelative,
  isSlaOverdue,
  normalizeSupportStatus,
  slaLabel,
  supportCategoryLabel,
  supportPriorityLabel,
  supportPriorityTone,
  supportReference,
  supportStatusLabel,
  supportStatusTone,
  type SupportTicketRow,
} from "@/lib/support";

import { Badge } from "./ui";
import { SupportClaimButton } from "./support-actions";

export function SupportTicketRowCard({
  row,
  staffId,
  isBootstrap,
  canAssign,
}: {
  row: SupportTicketRow;
  staffId: string | null;
  isBootstrap: boolean;
  canAssign: boolean;
}) {
  const status = normalizeSupportStatus(row.status);
  const assignedToMe = row.assignedStaffId
    ? row.assignedStaffId === staffId
    : Boolean(isBootstrap && status === "in_progress");
  const assignedToOther = Boolean(
    row.assignedStaffId && row.assignedStaffId !== staffId,
  );
  const final = ["resolved", "closed"].includes(status);
  const overdue = isSlaOverdue(row.slaDueAt, status);
  const requester = row.userName ?? row.requesterPhone;

  return (
    <div className="rounded-xl border border-[#E5EAE7] bg-white p-3 transition-colors hover:border-[#087E73]">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#F1F4F2] text-[10px] font-black text-[#5C6964]">
          {supportReference(row.ticketNumber).slice(-3)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={supportStatusTone(status)}>
              {supportStatusLabel(status)}
            </Badge>
            <Badge tone={supportPriorityTone(row.priority)}>
              {supportPriorityLabel(row.priority)}
            </Badge>
            <Badge>{supportCategoryLabel(row.category)}</Badge>
            {overdue && <Badge tone="coral">Overdue</Badge>}
          </div>
          <Link
            href={`/support/tickets/${row.id}`}
            className="mt-1 block truncate text-sm font-bold text-[#26332F] hover:text-[#087E73]"
          >
            {row.subject}
          </Link>
          <p className="truncate text-[11px] text-[#78847F]">
            {requester}
            {row.listingTitle ? ` · ${row.listingTitle}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#9AA5A0]">
            <span>{supportReference(row.ticketNumber)}</span>
            <span>Opened {formatRelative(row.createdAt)}</span>
            <span className={overdue ? "font-bold text-[#B83824]" : ""}>
              {slaLabel(row.slaDueAt)}
            </span>
            {row.assignedName && <span>Agent {row.assignedName}</span>}
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F4F2] pt-2">
        <p className="line-clamp-1 min-w-0 flex-1 text-[11px] text-[#78847F]">
          {row.description}
        </p>
        <div className="flex items-center gap-2">
          {!final && canAssign && (
            <SupportClaimButton
              ticketId={row.id}
              assignedToMe={assignedToMe}
              assignedToOther={assignedToOther}
              assignedName={row.assignedName}
            />
          )}
          <Link
            href={`/support/tickets/${row.id}`}
            className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-2.5 text-[11px] font-bold text-white hover:bg-[#066B62]"
          >
            Open
          </Link>
        </div>
      </div>
    </div>
  );
}
