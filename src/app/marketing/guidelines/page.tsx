import Link from "next/link";

import { Badge, Card, PageHeader } from "../ui";

const PLAYBOOK = [
  {
    title: "Growth review routine",
    steps: [
      "Review conversion funnel and zero-result searches before planning acquisition or landing-page work.",
      "Check landlord supply and renter demand by month to spot supply bottlenecks or seasonal shifts.",
      "Use audience language and contact-channel aggregates to choose outreach channels without exposing personal identifiers.",
    ],
  },
  {
    title: "Campaign discipline",
    steps: [
      "Keep existing pricing, featured fees, and contact-unlock prices unchanged unless a new business decision is approved.",
      "Confirm paid promotions are clearly labelled and review unlabelled campaign counts in compliance.",
      "Do not invent referral attribution; free contact credits are an acquisition proxy only.",
    ],
  },
  {
    title: "Privacy and audit integrity",
    steps: [
      "Use aggregated reporting only in this workspace; no account edits, messaging sends, or permission changes happen here.",
      "Never log or export OTPs, tokens, passwords, raw cookies, or full sensitive payloads.",
      "Report new server or client failures through the system-health pipeline without blocking user responses.",
    ],
  },
];

export default function MarketingGuidelinesPage() {
  return (
    <>
      <PageHeader eyebrow="Reference" title="Marketing playbook" description="Practical routines for growth review, campaign disclosure, and privacy-safe reporting." />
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
            <li>Allowed: read growth overview, campaigns, performance, acquisition, referral signals, promotional content, conversion, landing-page demand, experiments, audience aggregates, campaign reports, consent compliance, and analytics export where permitted.</li>
            <li>Not allowed: create or edit campaigns, send announcements, change pricing or unlock fees, toggle feature flags, manage user accounts, or expose personal contact details in marketing reports.</li>
            <li>Only the SuperAdmin can change your role, account status, or administrator permissions in the admin staff directory.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-sm font-black text-[#26332F]">Related workspaces</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/marketing/conversion" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Conversion analytics</Link>
            <Link href="/marketing/compliance" className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#5C6964] hover:border-[#087E73]">Consent &amp; compliance</Link>
            <Link href="/admin" className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]">Admin console</Link>
          </div>
        </Card>
      </div>
    </>
  );
}
