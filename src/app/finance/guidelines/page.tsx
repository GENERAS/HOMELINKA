import Link from "next/link";

import { Badge, Card, PageHeader } from "../ui";

const RULES = [
  { badge: "Reconcile carefully", tone: "amber" as const, title: "Match provider evidence before marking completed", body: "Only mark a payment completed when the provider reference/status confirms it. Failed or pending statuses must reflect the real provider outcome." },
  { badge: "Refund decisions", tone: "blue" as const, title: "Record a clear reason", body: "Approve, refund, or reject with a short note. The note is visible in the audit trail and helps support/admin understand the decision." },
  { badge: "Scope", tone: "teal" as const, title: "Work within your assigned area", body: "Finance access is scoped by province/district for listing-linked records. Escalate national or cross-scope cases to an administrator." },
  { badge: "No secrets", tone: "coral" as const, title: "Do not copy sensitive provider payloads into notes", body: "Keep notes factual. Never paste secrets, full raw provider payloads, or unnecessary personal data." },
];

export default function FinanceGuidelinesPage() {
  return (
    <>
      <PageHeader eyebrow="Reference" title="Finance playbook" description="Keep payment records accurate, decisions auditable, and renter outcomes clear." actions={<Link href="/finance/refunds" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Open refunds</Link>} />
      <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Core rules</h2>
          <div className="mt-3 space-y-3">
            {RULES.map((rule) => (
              <div key={rule.title} className="rounded-xl border border-[#F1F4F2] p-3">
                <div className="flex flex-wrap items-center gap-2"><Badge tone={rule.tone}>{rule.badge}</Badge><p className="text-sm font-bold text-[#26332F]">{rule.title}</p></div>
                <p className="mt-1 text-sm leading-6 text-[#78847F]">{rule.body}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
