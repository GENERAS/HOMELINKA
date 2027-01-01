import { redirect } from "next/navigation";
import { Suspense } from "react";
import { loadProvinces } from "@/lib/content-location";
import { getStaffSession } from "@/lib/staff-auth";
import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Provinces() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/content/provinces");
  const rows = await loadProvinces();
  return (<><PageHeader eyebrow="Locations" title="Province management" description="Read-only Rwanda province records and listing coverage." />
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8"><Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Provinces</h2><p className="text-xs text-[#78847F]">{rows.length} provinces.</p></div><div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No provinces" description="Province records appear after location data is loaded." /> : rows.map((row) => (<div key={row.code} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone="blue">Code {row.code}</Badge>{row.slug && <Badge>{row.slug}</Badge>}</div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.name}</p><p className="text-xs text-[#78847F]">{row.districts} districts · {row.listings} listings</p></div>))}</div></Card></div></>);
}
export default function Page() { return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Provinces /></Suspense>; }
