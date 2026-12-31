import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatDate, formatRelative, loadCampaigns, statusTone } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function CampaignManagement() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/campaigns");
  const rows = await loadCampaigns();
  return (
    <>
      <PageHeader eyebrow="Campaigns" title="Campaign management" description="Read-only register of paid promotions and featured placements. Create or change campaigns in the landlord workspace or admin console." />
      <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Campaign register</h2><p className="text-xs text-[#78847F]">{rows.length} campaign records linked to listings.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No campaigns" description="Campaign management data appears when featured promotion purchases are recorded." /> : rows.map((row) => (
            <div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3">
              <div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge tone="blue">{row.placement}</Badge><Badge tone={row.labelled ? "teal" : "coral"}>{row.labelled ? "labelled" : "unlabelled"}</Badge>{row.listingStatus && <Badge>{row.listingStatus}</Badge>}</div>
              <p className="mt-1 text-sm font-bold text-[#26332F]">{row.listingTitle}</p>
              <p className="mt-0.5 text-xs text-[#78847F]">{row.productKey} · {row.amountRwf.toLocaleString()} RWF · {row.districtName ?? "District not set"}, {row.provinceName ?? "Province not set"}</p>
              <p className="mt-0.5 text-xs text-[#9AA5A0]">Start {formatDate(row.startsAt)} · End {formatDate(row.endsAt)} · Created {formatRelative(row.createdAt)}</p>
            </div>
          ))}</div>
        </Card>
      </div>
    </>
  );
}

export default function CampaignsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><CampaignManagement /></Suspense>;
}
