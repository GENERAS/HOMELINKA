import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, statusTone } from "@/lib/district-admin";
import { db } from "@/db";
import { locationCorrections } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Issues() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/national/issues");
  const rows = await db.select({
    id: locationCorrections.id,
    locationLevel: locationCorrections.locationLevel,
    locationCode: locationCorrections.locationCode,
    currentName: locationCorrections.currentName,
    proposedName: locationCorrections.proposedName,
    note: locationCorrections.note,
    status: locationCorrections.status,
    createdAt: locationCorrections.createdAt,
  }).from(locationCorrections).where(eq(locationCorrections.status, "pending")).orderBy(desc(locationCorrections.createdAt)).limit(60);
  return (
    <>
      <PageHeader eyebrow="Geographic content" title="Location issues" description="Pending location-name corrections nationwide." />
      <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Pending corrections</h2><p className="text-xs text-[#78847F]">Escalate name or boundary problems to the super-console geography team.</p></div>
          <div className="space-y-2 p-3">{rows.length === 0 ? <EmptyState title="No location issues" description="Pending corrections nationwide appear here." /> : rows.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(row.status)}>{row.status}</Badge><Badge>{row.locationLevel}</Badge><Badge tone="blue">{row.locationCode}</Badge></div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.currentName || "Unnamed"} &rarr; {row.proposedName}</p><p className="mt-0.5 text-xs text-[#78847F]">{row.note} · {formatRelative(row.createdAt)}</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function NationalIssuesPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Issues /></Suspense>;
}
