import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadDistrictVerification, statusTone } from "@/lib/district-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Verification() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/district/verification");
  const rows = await loadDistrictVerification(session, 60);
  return (
    <>
      <PageHeader eyebrow="District verification" title="Local verification status" description="Submitted, under-review, and needs-more-info cases in your area." />
      <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0">
          <div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Verification cases</h2><p className="text-xs text-[#78847F]">Track local landlord and property verification progress.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No pending verification" description="Verification cases in your area will appear here." /> : rows.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge>{row.subjectType}</Badge>{row.districtName && <Badge tone="blue">{row.districtName}</Badge>}</div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.listingTitle ?? `Verification: ${row.subjectType}`}</p><p className="mt-0.5 text-xs text-[#78847F]">{row.evidenceSummary || "No summary provided"} · {formatRelative(row.createdAt)}</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function DistrictVerificationPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Verification /></Suspense>;
}
