import Link from "next/link";

import { Badge, Card, PageHeader } from "../ui";

const DECISIONS = [
  {
    badge: "Approve",
    tone: "teal" as const,
    title: "Evidence is complete and consistent",
    body: "Names, phone numbers, identity details, property address, and ownership documents match the listing or account record. Approving stamps the relevant verification timestamp.",
  },
  {
    badge: "Request info",
    tone: "blue" as const,
    title: "The landlord can fix the problem",
    body: "Use this when a document is unreadable, a detail is missing, or the submitted evidence does not match but could be corrected. The case stays open and the landlord is notified.",
  },
  {
    badge: "Reject",
    tone: "coral" as const,
    title: "The claim is false or cannot be verified",
    body: "Use rejection for fraudulent, mismatched, or unsupported claims after you have considered whether more information could resolve the issue. Always record a clear reason.",
  },
];

export default function VerificationGuidelinesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="Verification guidelines"
        description="Use the same evidence standard for every case. When in doubt, request more information before making a final decision."
        actions={
          <Link
            href="/verification/queue"
            className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62]"
          >
            Back to queue
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Evidence standard</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <p className="text-xs font-bold text-[#26332F]">Identity checks</p>
              <ul className="mt-1.5 space-y-1.5 text-[11px] leading-5 text-[#5C6964]">
                <li>Full name matches the national ID and account profile.</li>
                <li>Phone number is verified and belongs to the applicant.</li>
                <li>Photo and ID details are legible and unaltered.</li>
                <li>No duplicate account indicators or conflicting identities.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <p className="text-xs font-bold text-[#26332F]">Property checks</p>
              <ul className="mt-1.5 space-y-1.5 text-[11px] leading-5 text-[#5C6964]">
                <li>Address, sector, district, and province match the listing.</li>
                <li>Ownership or authorization document names the landlord.</li>
                <li>Photos are recent, show the property, and are not duplicated.</li>
                <li>Rent and property type match the submitted record.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <p className="text-xs font-bold text-[#26332F]">Organization checks</p>
              <ul className="mt-1.5 space-y-1.5 text-[11px] leading-5 text-[#5C6964]">
                <li>Organization name and registration details match the record.</li>
                <li>The staff member is authorized to act for the organization.</li>
                <li>Listings attached to the organization use the same identity.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <p className="text-xs font-bold text-[#26332F]">Evidence quality</p>
              <ul className="mt-1.5 space-y-1.5 text-[11px] leading-5 text-[#5C6964]">
                <li>Documents are readable, complete, and not expired.</li>
                <li>Dates and reference numbers are consistent across evidence.</li>
                <li>Notes describe what you checked, not personal opinions.</li>
              </ul>
            </div>
          </div>
        </Card>

        <section className="space-y-3">
          <h2 className="text-sm font-black text-[#26332F]">Decision guide</h2>
          {DECISIONS.map((decision) => (
            <Card key={decision.badge}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={decision.tone}>{decision.badge}</Badge>
                <p className="text-sm font-bold text-[#26332F]">{decision.title}</p>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-[#5C6964]">
                {decision.body}
              </p>
            </Card>
          ))}
        </section>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Privacy and audit</h2>
          <p className="mt-1.5 text-[11px] leading-5 text-[#5C6964]">
            Verification evidence can include identity documents and personal
            contact details. Access only what you need for the case in front of
            you, do not copy evidence into personal channels, and record clear
            reasons for decisions. Claims, releases, requests, approvals, and
            rejections are written to the staff audit trail.
          </p>
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Escalation</h2>
          <p className="mt-1.5 text-[11px] leading-5 text-[#5C6964]">
            Escalate suspected fraud, duplicate accounts, or conflicting
            ownership claims to the operations manager or national
            administrator. Do not approve a case while an ownership dispute is
            unresolved.
          </p>
        </Card>
      </div>
    </>
  );
}
