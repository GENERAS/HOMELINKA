import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadProvinceLandlords } from "@/lib/province-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Landlords() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/province/landlords");
  const rows = await loadProvinceLandlords(session, 50);
  return (
    <>
      <PageHeader eyebrow="Regional landlord activity" title="Landlords" description="Landlords with listings across the province, ordered by latest activity." />
      <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Landlords in scope</h2><p className="text-xs text-[#78847F]">Listing counts, availability, and last submission.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No landlords in scope" description="Landlord activity appears once regional listings exist." /> : rows.map((row) => (<div key={row.landlordPhone} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold text-[#26332F]">{row.landlordName || row.landlordPhone}</p><p className="text-xs text-[#78847F]">{row.landlordPhone} · {formatRelative(row.latestCreatedAt)}</p></div><div className="flex flex-wrap gap-1.5"><Badge tone="teal">{row.availableListings} available</Badge><Badge tone="amber">{row.pendingListings} pending</Badge><Badge>{row.totalListings} total</Badge></div></div></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function ProvinceLandlordsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Landlords /></Suspense>;
}
