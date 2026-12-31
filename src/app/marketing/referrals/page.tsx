import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatDate, loadReferralSignals, statusTone } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "../ui";

async function ReferralPrograms() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/referrals");
  const { credits, referralContent, referralFlags } = await loadReferralSignals();
  return (
    <>
      <PageHeader eyebrow="Acquisition" title="Referral programs" description="No dedicated referral attribution table is configured. Review free contact-credit distribution and referral-related messaging signals." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Stat label="Seekers with free credits" value={credits.creditedSeekers} />
          <Stat label="Free credits issued" value={credits.creditsIssued} />
        </section>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Referral notes</h2><p className="text-xs text-[#78847F]">Attribution, invites, and referral rewards are not tracked separately yet.</p></div><div className="p-4 text-sm leading-6 text-[#78847F]">Free unlock credits are shown as an acquisition proxy only. Do not treat them as confirmed referrals without an attribution source.</div></Card>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Referral-related announcements</h2><p className="text-xs text-[#78847F]">Messages mentioning referrals.</p></div>
            <div className="space-y-2 p-3">{referralContent.length === 0 ? <EmptyState title="No referral announcements" description="Announcements mentioning referrals appear here." /> : referralContent.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge>{row.audience}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="text-xs text-[#78847F]">{formatDate(row.createdAt)}</p></div>))}</div>
          </Card>
          <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Referral-related flags</h2><p className="text-xs text-[#78847F]">Feature flags referencing referrals.</p></div>
            <div className="space-y-2 p-3">{referralFlags.length === 0 ? <EmptyState title="No referral flags" description="Feature flags referencing referrals appear here." /> : referralFlags.map((row) => (<div key={row.key} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex gap-1.5"><Badge tone={row.enabled ? "teal" : "gray"}>{row.enabled ? "enabled" : "disabled"}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.name}</p><p className="text-xs text-[#78847F]">{row.key} · {row.rolloutPct}% rollout</p></div>))}</div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function ReferralsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><ReferralPrograms /></Suspense>;
}
