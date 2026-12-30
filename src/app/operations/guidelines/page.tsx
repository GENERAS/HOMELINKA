import Link from "next/link";

import { Badge, Card, PageHeader } from "../ui";

const PLAYBOOK = [
  {
    title: "Daily queue sweep",
    steps: [
      "Review overdue and high-priority support tickets first; reassign during handoffs.",
      "Check pending moderation and verification queues for stalls in your geographic scope.",
      "Confirm open reports have an owner and that escalations are visible to department leads.",
    ],
  },
  {
    title: "Service-level monitoring",
    steps: [
      "Watch the 24h throughput and SLA breach panels on the incidents page.",
      "Escalate recurring system errors to the SuperAdmin console with root cause and regression checks.",
      "Never expose OTPs, tokens, passwords, raw cookies, or full sensitive payloads in notes.",
    ],
  },
  {
    title: "Staff coordination",
    steps: [
      "Balance workload using the team workload view and quick reassignment controls.",
      "Use the admin staff directory for role or scope changes that require administrator rights.",
      "Keep audit visibility intact by performing actions through permission-gated endpoints.",
    ],
  },
];

export default function OperationsGuidelinesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="Operations playbook"
        description="Practical daily routines for keeping queues, handoffs, escalations, and service levels healthy."
      />
      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        {PLAYBOOK.map((section, index) => (
          <Card key={section.title}>
            <div className="flex items-center gap-2"><Badge tone="teal">{index + 1}</Badge><h2 className="text-sm font-black text-[#26332F]">{section.title}</h2></div>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-6 text-[#5C6964]">
              {section.steps.map((step) => <li key={step}>{step}</li>)}
            </ul>
          </Card>
        ))}
        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Related workspaces</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/operations/queues" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Queue monitoring</Link>
            <Link href="/operations/incidents" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Incidents & SLAs</Link>
            <Link href="/admin" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Admin console</Link>
          </div>
        </Card>
      </div>
    </>
  );
}
