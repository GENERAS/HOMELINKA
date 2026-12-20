import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { getStaffSession } from "@/lib/staff-auth";
import {
  formatDate,
  formatRelative,
  formatRwf,
  loadCaseAudit,
  loadVerificationCase,
  metadataValue,
  verificationActionLabel,
  verificationPermissions,
  verificationReference,
  verificationStatusLabel,
  verificationStatusTone,
  verificationSubjectLabel,
} from "@/lib/verification";

import { Badge, Card, PageHeader, Stat } from "../../ui";
import { VerificationActions } from "../../verification-actions";

function location(row: {
  listingNeighborhood: string | null;
  listingSectorName: string | null;
  listingDistrictName: string | null;
  listingProvinceName: string | null;
}): string {
  return (
    [
      row.listingNeighborhood,
      row.listingSectorName,
      row.listingDistrictName,
      row.listingProvinceName,
    ]
      .filter(Boolean)
      .join(", ") || "Not provided"
  );
}

function EvidenceItem({
  label,
  value,
  ok,
}: {
  label: string;
  value: string;
  ok?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] py-2 last:border-0">
      <span className="text-[11px] text-[#78847F]">{label}</span>
      <span
        className={
          "text-right text-[11px] font-semibold " +
          (ok === true
            ? "text-[#087E73]"
            : ok === false
              ? "text-[#B83824]"
              : "text-[#26332F]")
        }
      >
        {value}
      </span>
    </div>
  );
}

async function CaseDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/verification");

  const { id } = await params;
  const row = await loadVerificationCase(session, id);
  if (!row) notFound();

  const audit = await loadCaseAudit(row.id, 30);
  const permissions = verificationPermissions(session);
  const final = ["approved", "verified", "rejected", "expired"].includes(
    row.status,
  );
  const assignedToMe = row.assignedStaffId
    ? row.assignedStaffId === session.staffId
    : Boolean(
        session.isBootstrap && ["under_review", "in_review"].includes(row.status),
      );
  const assignedToOther = Boolean(
    row.assignedStaffId && row.assignedStaffId !== session.staffId,
  );
  const title =
    row.listingTitle ??
    row.organizationName ??
    row.userName ??
    verificationSubjectLabel(row.subjectType);
  const subject = verificationSubjectLabel(row.subjectType);
  const identityAt = row.listingIdentityVerifiedAt;
  const landlordAt = row.listingLandlordVerifiedAt;
  const propertyAt = row.listingPropertyVerifiedAt;

  return (
    <>
      <PageHeader
        eyebrow={`${verificationReference(row.id)} · ${subject}`}
        title={title}
        description={
          final
            ? `Decision recorded ${formatDate(row.decidedAt, true)}.`
            : `Submitted ${formatDate(row.createdAt, true)} · Updated ${formatRelative(row.updatedAt)}.`
        }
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
              href="/verification/queue"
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
            value={verificationStatusLabel(row.status)}
            hint={final ? "Final decision" : "Open case"}
          />
          <Stat
            label="Assigned"
            value={row.assignedName ?? (assignedToMe ? "You" : "Unassigned")}
            hint={assignedToOther ? "Another officer" : "Review owner"}
          />
          <Stat
            label="Submitted"
            value={formatRelative(row.createdAt)}
            hint={formatDate(row.createdAt)}
          />
          <Stat
            label="Last update"
            value={formatRelative(row.updatedAt)}
            hint={formatDate(row.updatedAt)}
          />
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-black text-[#26332F]">Evidence and claim</h2>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone={verificationStatusTone(row.status)}>
                    {verificationStatusLabel(row.status)}
                  </Badge>
                  <Badge>{subject}</Badge>
                </div>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-[#5C6964]">
                {row.evidenceSummary ??
                  "No evidence summary was supplied with this case. Review the listing photos, account profile, and documents before deciding."}
              </p>
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">
                {row.listingTitle ? "Property record" : "Account record"}
              </h2>
              <div className="mt-2">
                {row.listingTitle ? (
                  <>
                    <EvidenceItem label="Listing" value={row.listingTitle} />
                    <EvidenceItem
                      label="Location"
                      value={location(row)}
                    />
                    <EvidenceItem
                      label="Rent"
                      value={row.listingRent != null ? formatRwf(row.listingRent) : "Not set"}
                    />
                    <EvidenceItem
                      label="Listing status"
                      value={row.listingStatus ?? "Unknown"}
                    />
                    <EvidenceItem
                      label="Landlord name"
                      value={row.listingLandlordName ?? row.userName ?? "Not set"}
                    />
                    <EvidenceItem
                      label="Landlord phone"
                      value={row.listingLandlordPhone ?? row.userPhone ?? "Not set"}
                    />
                    {row.organizationName && (
                      <EvidenceItem
                        label="Organization"
                        value={`${row.organizationName}${row.organizationStatus ? ` · ${row.organizationStatus}` : ""}`}
                      />
                    )}
                  </>
                ) : (
                  <>
                    <EvidenceItem label="Account name" value={row.userName ?? "Not set"} />
                    <EvidenceItem label="Phone" value={row.userPhone ?? "Not set"} />
                    <EvidenceItem label="Email" value={row.userEmail ?? "Not set"} />
                    <EvidenceItem label="Account status" value={row.userStatus ?? "Unknown"} />
                    {row.organizationName && (
                      <EvidenceItem label="Organization" value={row.organizationName} />
                    )}
                  </>
                )}
              </div>
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Verification stamps</h2>
              <div className="mt-2">
                <EvidenceItem
                  label="Identity verified"
                  value={identityAt ? formatDate(identityAt) : "Not verified"}
                  ok={Boolean(identityAt)}
                />
                <EvidenceItem
                  label="Landlord verified"
                  value={landlordAt ? formatDate(landlordAt) : "Not verified"}
                  ok={Boolean(landlordAt)}
                />
                <EvidenceItem
                  label="Property verified"
                  value={propertyAt ? formatDate(propertyAt) : "Not verified"}
                  ok={Boolean(propertyAt)}
                />
                <EvidenceItem
                  label="Phone verified"
                  value={row.userPhoneVerifiedAt ? formatDate(row.userPhoneVerifiedAt) : "Not verified"}
                  ok={Boolean(row.userPhoneVerifiedAt)}
                />
              </div>
            </Card>

            {row.decisionReason || row.decidedAt ? (
              <Card>
                <h2 className="text-sm font-black text-[#26332F]">Current decision</h2>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-[#5C6964]">
                  {row.decisionReason ?? "No decision note recorded."}
                </p>
                <p className="mt-2 text-[11px] text-[#9AA5A0]">
                  {row.decidedByName ?? "Staff"}
                  {row.decidedAt ? ` · ${formatDate(row.decidedAt, true)}` : ""}
                </p>
              </Card>
            ) : null}

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Case activity</h2>
              {audit.length === 0 ? (
                <p className="mt-2 text-[11px] text-[#78847F]">
                  No audit entries recorded for this case yet.
                </p>
              ) : (
                <ol className="mt-2 space-y-3">
                  {audit.map((entry) => {
                    const decision = metadataValue(entry.metadata, "decision");
                    return (
                      <li key={entry.id} className="flex gap-2.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#087E73]" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#26332F]">
                            {verificationActionLabel(entry.action)}
                            {decision ? ` · ${decision.replaceAll("_", " ")}` : ""}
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
                    );
                  })}
                </ol>
              )}
            </Card>
          </div>

          <aside className="space-y-4">
            <Card className="lg:sticky lg:top-4">
              <h2 className="text-sm font-black text-[#26332F]">Review decision</h2>
              <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
                {final
                  ? `This case is closed as ${verificationStatusLabel(row.status).toLowerCase()}.`
                  : assignedToOther
                    ? "Another officer owns this case. You can still open the evidence, but coordinate before deciding."
                    : "Claim the case to start review, then approve, request more information, or reject."}
              </p>
              {!final ? (
                <div className="mt-3">
                  <VerificationActions
                    caseId={row.id}
                    status={row.status}
                    subjectLabel={subject}
                    assignedToMe={assignedToMe}
                    assignedToOther={assignedToOther}
                    assignedName={row.assignedName}
                    canReview={permissions.canReview}
                    canApprove={permissions.canApprove}
                    canReject={permissions.canReject}
                  />
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3">
                  <Badge tone={verificationStatusTone(row.status)}>
                    {verificationStatusLabel(row.status)}
                  </Badge>
                  <p className="mt-2 text-[11px] leading-5 text-[#5C6964]">
                    {row.decisionReason ?? "No decision note recorded."}
                  </p>
                </div>
              )}
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Case metadata</h2>
              <div className="mt-2">
                <EvidenceItem
                  label="Reference"
                  value={verificationReference(row.id)}
                />
                <EvidenceItem label="Case ID" value={row.id.slice(0, 8)} />
                <EvidenceItem label="Subject" value={subject} />
                <EvidenceItem
                  label="Listing ID"
                  value={row.listingId ? row.listingId.slice(0, 8) : "None"}
                />
                <EvidenceItem
                  label="Account ID"
                  value={row.userId ? row.userId.slice(0, 8) : "None"}
                />
              </div>
            </Card>

            <Card>
              <h2 className="text-sm font-black text-[#26332F]">Reminder</h2>
              <p className="mt-1.5 text-[11px] leading-5 text-[#5C6964]">
                Request more information when the issue can be corrected.
                Approving stamps the verification timestamp on the linked
                listing or all of the landlord&apos;s listings.
              </p>
              <Link
                href="/verification/guidelines"
                className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
              >
                Review guidelines
              </Link>
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}

export default function VerificationCasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}>
      <CaseDetail params={params} />
    </Suspense>
  );
}
