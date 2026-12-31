import Link from "next/link";

import { Badge, Card, PageHeader } from "../ui";

const PLAYBOOK = [
  {
    title: "Daily district sweep",
    steps: [
      "Review alerts first, then open complaints and SLA-overdue support tickets in your area.",
      "Check pending verification cases and local landlord activity for stalled listings.",
      "Escalate urgent items to the support or operations workspace with clear context.",
    ],
  },
  {
    title: "Geographic data quality",
    steps: [
      "Monitor location-name corrections and report recurring sector, cell, or village mismatches.",
      "Verify district and province labels on properties before escalating boundary issues.",
      "Route approved name corrections through the SuperAdmin geography console.",
    ],
  },
  {
    title: "Privacy and scope discipline",
    steps: [
      "Work only within your assigned district or province scope.",
      "Never expose OTPs, tokens, passwords, raw cookies, or full sensitive payloads in notes.",
      "Use permission-gated admin endpoints so actions remain auditable.",
    ],
  },
];

export default function DistrictGuidelinesPage() {
  return (
    <>
      <PageHeader eyebrow="Reference" title="District playbook" description="Practical routines for local property oversight, complaints, verification, and escalations." />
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
            <li>Allowed: view assigned-district properties, landlords, complaints, verification, authorized staff, reports, location issues, and escalations.</li>
            <li>Not allowed: approve or suspend listings or users, change platform settings or pricing, manage payments or refunds, invite or change staff, or approve geographic name corrections.</li>
            <li>Your SuperAdmin controls your role, geographic scope, and account status in the admin staff directory at any time.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Related workspaces</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/district/reports" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">District reports</Link>
            <Link href="/district/escalations" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Escalations</Link>
            <Link href="/admin" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Admin console</Link>
          </div>
        </Card>
      </div>
    </>
  );
}
