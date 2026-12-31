import Link from "next/link";

import { Badge, Card, PageHeader } from "../ui";

const PLAYBOOK = [
  {
    title: "Daily national sweep",
    steps: [
      "Review national alerts, SLA-overdue tickets, and open incidents before district and province reports.",
      "Watch province and district performance shifts to spot supply bottlenecks or concentrated complaints.",
      "Escalate root-cause fixes with regression checks through the SuperAdmin console.",
    ],
  },
  {
    title: "Policy and rollout discipline",
    steps: [
      "Monitor platform settings, feature flags, announcements, and terms acceptance before national changes.",
      "Coordinate province and district administrator assignments through the permissions-gated staff directory.",
      "Keep public pricing and unlock fees unchanged unless a new business decision is approved.",
    ],
  },
  {
    title: "Privacy and audit integrity",
    steps: [
      "Use nationwide access only for legitimate oversight and keep actions auditable.",
      "Never expose OTPs, tokens, passwords, raw cookies, or full sensitive payloads in notes.",
      "Report new server or client failures through the system-health pipeline without blocking user responses.",
    ],
  },
];

export default function NationalGuidelinesPage() {
  return (
    <>
      <PageHeader eyebrow="Reference" title="National playbook" description="Practical routines for nationwide oversight, policy monitoring, and cross-province escalation." />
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
          <h2 className="text-sm font-black text-[#26332F]">What you can and cannot do</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-6 text-[#5C6964]">
            <li>Allowed: nationwide overview, province and district performance, marketplace activity, reports, escalations, regional staff oversight, policy monitoring, and exportable analytics; view platform settings.</li>
            <li>Not allowed: edit platform settings, pricing, or feature flags, approve or suspend listings or users, manage payments or refunds, invite staff, or approve geographic name corrections.</li>
            <li>Only the SuperAdmin can change your role, account status, or administrator permissions in the admin staff directory.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Related workspaces</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/national/provinces" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Province performance</Link>
            <Link href="/national/policy" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Policy monitoring</Link>
            <Link href="/admin" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Admin console</Link>
          </div>
        </Card>
      </div>
    </>
  );
}
