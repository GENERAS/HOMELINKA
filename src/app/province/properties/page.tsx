import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatDate, formatRelative, loadProvinceProperties, statusTone } from "@/lib/province-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Properties() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/province/properties");
  const rows = await loadProvinceProperties(session, 60);
  return (
    <>
      <PageHeader eyebrow="Regional property activity" title="Properties" description="Newest listings across the province, with district and status." />
      <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Regional listings</h2><p className="text-xs text-[#78847F]">Status, district, landlord contact, and rent.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No regional properties" description="Listings in your province appear here." /> : rows.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap items-center gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge>{row.propertyType}</Badge>{row.districtName && <Badge tone="blue">{row.districtName}</Badge>}</div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="truncate text-xs text-[#78847F]">{row.provinceName ?? "Province"} · {row.landlordPhone} · {row.rentRwf.toLocaleString("en-US")} RWF · {formatDate(row.createdAt)} ({formatRelative(row.createdAt)})</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function ProvincePropertiesPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Properties /></Suspense>;
}
