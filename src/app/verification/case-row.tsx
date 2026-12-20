import Link from "next/link";

import {
  formatDate,
  formatRelative,
  formatRwf,
  verificationReference,
  verificationStatusLabel,
  verificationStatusTone,
  verificationSubjectLabel,
  type VerificationCaseRow,
} from "@/lib/verification";

import { Badge } from "./ui";
import { VerificationClaimButton } from "./verification-actions";

function locationLabel(row: VerificationCaseRow): string {
  return (
    [
      row.listingNeighborhood,
      row.listingSectorName,
      row.listingDistrictName,
      row.listingProvinceName,
    ]
      .filter(Boolean)
      .join(", ") || "Account-level verification"
  );
}

export function VerificationCaseRowCard({
  row,
  staffId,
  isBootstrap,
  canReview,
}: {
  row: VerificationCaseRow;
  staffId: string | null;
  isBootstrap: boolean;
  canReview: boolean;
}) {
  const assignedToMe = row.assignedStaffId
    ? row.assignedStaffId === staffId
    : Boolean(isBootstrap && ["under_review", "in_review"].includes(row.status));
  const assignedToOther = Boolean(
    row.assignedStaffId && row.assignedStaffId !== staffId,
  );
  const final = ["approved", "verified", "rejected", "expired"].includes(
    row.status,
  );
  const title =
    row.listingTitle ??
    row.organizationName ??
    row.userName ??
    verificationSubjectLabel(row.subjectType);

  return (
    <div className="rounded-xl border border-[#E5EAE7] bg-white p-3 transition-colors hover:border-[#087E73]">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#F1F4F2] text-[10px] font-black text-[#5C6964]">
          {verificationReference(row.id).slice(3, 6)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={verificationStatusTone(row.status)}>
              {verificationStatusLabel(row.status)}
            </Badge>
            <Badge>{verificationSubjectLabel(row.subjectType)}</Badge>
            {row.listingRent != null && (
              <span className="text-[11px] font-bold text-[#5C6964]">
                {formatRwf(row.listingRent)}
              </span>
            )}
          </div>
          <Link
            href={`/verification/cases/${row.id}`}
            className="mt-1 block truncate text-sm font-bold text-[#26332F] hover:text-[#087E73]"
          >
            {title}
          </Link>
          <p className="truncate text-[11px] text-[#78847F]">{locationLabel(row)}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#9AA5A0]">
            <span>{verificationReference(row.id)}</span>
            <span>Submitted {formatRelative(row.createdAt)}</span>
            {row.decidedAt && <span>Decided {formatDate(row.decidedAt)}</span>}
            {row.assignedName && <span>Officer {row.assignedName}</span>}
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F4F2] pt-2">
        <p className="line-clamp-1 min-w-0 flex-1 text-[11px] text-[#78847F]">
          {row.evidenceSummary ?? row.decisionReason ?? "No evidence note supplied."}
        </p>
        <div className="flex items-center gap-2">
          {!final && canReview && (
            <VerificationClaimButton
              caseId={row.id}
              assignedToMe={assignedToMe}
              assignedToOther={assignedToOther}
              assignedName={row.assignedName}
            />
          )}
          <Link
            href={`/verification/cases/${row.id}`}
            className="inline-flex min-h-8 items-center rounded-lg bg-[#087E73] px-2.5 text-[11px] font-bold text-white hover:bg-[#066B62]"
          >
            Review
          </Link>
        </div>
      </div>
    </div>
  );
}
