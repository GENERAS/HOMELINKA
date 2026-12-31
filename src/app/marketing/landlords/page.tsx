import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatDate, loadLandlordAcquisition, statusTone } from "@/lib/marketing";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader, Stat } from "../ui";

async function LandlordAcquisition() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/marketing/landlords");
  const { supply, activeRoles, organizations } = await loadLandlordAcquisition();
  return (
    <>
      <PageHeader eyebrow="Acquisition" title="Landlord acquisition" description="Supply-side growth measured from aggregated listings, roles, and organizations. No personal contact details are shown." />
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Stat label="Distinct landlord phones" value={supply.totalLandlordPhones} />
          <Stat label="Account roles" value={activeRoles} hint="Landlord and representative" />
          <Stat label="Organizations" value={organizations.length} />
          <Stat label="Available listings" value={supply.availableListings} hint={`${supply.totalListings} total`} />
        </section>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Registered landlord organizations</h2><p className="text-xs text-[#78847F]">Newest organization accounts.</p></div>
          <div className="space-y-2 p-3">{organizations.length === 0 ? <EmptyState title="No organizations" description="Organization accounts appear here when landlords register one." /> : organizations.map((row) => (<div key={row.id} className="flex items-center justify-between rounded-xl border border-[#E5EAE7] bg-white p-3"><div><div className="flex gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.name}</p><p className="text-xs text-[#78847F]">Created {formatDate(row.createdAt)}</p></div></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function LandlordsPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><LandlordAcquisition /></Suspense>;
}
