import Link from "next/link";

import { Badge, Card, PageHeader } from "../ui";

const STATUS_GUIDE = [
  {
    badge: "Open",
    tone: "coral" as const,
    title: "New or waiting for first response",
    body: "Claim the ticket, acknowledge the issue, and ask for any missing detail. Payment and appeal tickets should be picked up first.",
  },
  {
    badge: "In progress",
    tone: "amber" as const,
    title: "Actively being investigated",
    body: "Use for tickets where the team is checking a listing, payment, account, or verification record. Add an internal note if another agent needs context.",
  },
  {
    badge: "Waiting",
    tone: "blue" as const,
    title: "Waiting on the requester",
    body: "Use after asking a clear question or requesting a document. Set this after sending the reply so the queue reflects the next actor.",
  },
  {
    badge: "Resolved / Closed",
    tone: "teal" as const,
    title: "Issue handled",
    body: "Resolve after the fix is confirmed or the policy outcome is explained. Record a resolution note so future agents understand what happened.",
  },
];

const CATEGORY_GUIDE = [
  ["General", "Questions that do not fit another category. Ask enough to route correctly."],
  ["Listing", "Wrong details, unavailable property, photo issues, or listing status."],
  ["Payment", "Unlock charges, duplicate payments, refund requests, or receipts."],
  ["Account", "Phone number, login, profile, role, or organization membership."],
  ["Verification", "Identity, landlord, or property verification status and evidence."],
  ["Appeal", "A landlord asking for review after a listing or account action."],
  ["Technical", "Broken form, upload failure, page error, or SMS/OTP issue."],
];

export default function SupportGuidelinesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="Support playbook"
        description="Aim for a clear first response, one next action, and a documented resolution. Use internal notes for context the requester should not see."
        actions={
          <Link
            href="/support/queue"
            className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-[11px] font-bold text-white hover:bg-[#066B62]"
          >
            Back to queue
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <Card>
          <h2 className="text-sm font-black text-[#26332F]">First response</h2>
          <ol className="mt-2 space-y-2 text-[11px] leading-5 text-[#5C6964]">
            <li>
              <span className="font-bold text-[#26332F]">1. Read the ticket and linked record.</span>{" "}
              Check the listing, requester phone, account status, and any prior support activity.
            </li>
            <li>
              <span className="font-bold text-[#26332F]">2. Claim it.</span>{" "}
              Ownership prevents two agents from replying at the same time.
            </li>
            <li>
              <span className="font-bold text-[#26332F]">3. Say what happens next.</span>{" "}
              Give a concrete next step, not only “we are checking.”
            </li>
            <li>
              <span className="font-bold text-[#26332F]">4. Use waiting when blocked.</span>{" "}
              If you need a document or answer, reply then set the ticket to waiting.
            </li>
            <li>
              <span className="font-bold text-[#26332F]">5. Record the resolution.</span>{" "}
              Explain the outcome and close only when the issue is genuinely handled.
            </li>
          </ol>
        </Card>

        <section className="space-y-3">
          <h2 className="text-sm font-black text-[#26332F]">Status guide</h2>
          {STATUS_GUIDE.map((item) => (
            <Card key={item.badge}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={item.tone}>{item.badge}</Badge>
                <p className="text-sm font-bold text-[#26332F]">{item.title}</p>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-[#5C6964]">{item.body}</p>
            </Card>
          ))}
        </section>

        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3">
            <h2 className="text-sm font-black text-[#26332F]">Category guide</h2>
          </div>
          <ul className="divide-y divide-[#F1F4F2]">
            {CATEGORY_GUIDE.map(([category, guidance]) => (
              <li key={category} className="px-4 py-2.5">
                <p className="text-xs font-bold text-[#26332F]">{category}</p>
                <p className="text-[11px] leading-5 text-[#5C6964]">{guidance}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Priority and SLA</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <p className="text-xs font-bold text-[#26332F]">Urgent / high</p>
              <p className="mt-1 text-[11px] leading-5 text-[#5C6964]">
                Payment loss, account lockout, suspected fraud, or a listing/account
                action that blocks the landlord&apos;s business. Pick up first.
              </p>
            </div>
            <div className="rounded-xl border border-[#F1F4F2] p-3">
              <p className="text-xs font-bold text-[#26332F]">Normal / low</p>
              <p className="mt-1 text-[11px] leading-5 text-[#5C6964]">
                General questions, feature requests, and issues with a safe
                workaround. Keep the SLA visible and avoid silent waits.
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Internal notes and privacy</h2>
          <p className="mt-1.5 text-[11px] leading-5 text-[#5C6964]">
            Internal notes are for the support team and are not sent to the
            requester. Do not place passwords, OTPs, full payment credentials, or
            unnecessary identity details in ticket notes. Replies and status
            changes create notifications and audit entries.
          </p>
        </Card>
      </div>
    </>
  );
}
