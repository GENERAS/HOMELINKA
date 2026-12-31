import Link from "next/link";

import { Badge, Card, PageHeader } from "../ui";

const PLAYBOOK = [
  {
    title: "Daily provincial sweep",
    steps: [
      "Review alerts first, then open complaints and SLA-overdue support tickets across districts.",
      "Compare district listing and verification activity to spot stalls or unusual spikes.",
      "Escalate recurring cross-district issues to operations or the SuperAdmin console.",
    ],
  },
  {
    title: "District administrator oversight",
    steps: [
      "Check district administrator coverage and sign-in activity where authorized.",
      "Coordinate handoffs when a district scope changes or an administrator is unavailable.",
      "Route permissions and scope changes through the admin staff directory.",
    ],
  },
  {
    title: "Privacy and scope discipline",
    steps: [
      "Work only within your assigned province scope unless you hold national rights.",
      "Never expose OTPs, tokens, passwords, raw cookies, or full sensitive payloads in notes.",
      "Use permission-gated admin endpoints so actions remain auditable.",
    ],
  },
];

export default function ProvinceGuidelinesPage() {
  return (
    <>
      <PageHeader eyebrow="Reference" title="Province playbook" description="Practical routines for district comparisons, regional oversight, escalations, and notifications." />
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
            <li>Allowed: view province-wide properties, landlords, complaints, verification, district comparisons, district administrators, reports, location issues, and escalations; assign authorized support or staff work where permitted.</li>
            <li>Not allowed: approve or suspend listings or users, change platform settings or pricing, manage payments or refunds, invite staff, or approve geographic name corrections.</li>
            <li>Your SuperAdmin controls your role, geographic scope, and account status in the admin staff directory at any time.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Related workspaces</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/province/districts" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">District comparisons</Link>
            <Link href="/province/escalations" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Escalations</Link>
            <Link href="/admin" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Admin console</Link>
          </div>
        </Card>
      </div>
    </>
  );
}
