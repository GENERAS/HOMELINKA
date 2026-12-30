import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatRelative, loadMarketplaceActivity } from "@/lib/national-admin";
import { getStaffSession } from "@/lib/staff-auth";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

async function Activity() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login?next=/national/activity");
  const { recentListings, recentSearches } = await loadMarketplaceActivity();
  return (
    <>
      <PageHeader eyebrow="Nationwide activity" title="Marketplace activity" description="Latest properties published and searches recorded across Rwanda." />
      <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Recent listings</h2><p className="text-xs text-[#78847F]">Newest submissions nationwide.</p></div>
          <div className="space-y-2 p-3">{recentListings.length === 0 ? <EmptyState title="No listings" description="Recent listings appear here." /> : recentListings.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><div className="flex flex-wrap gap-1.5"><Badge>{row.status}</Badge>{row.provinceName && <Badge tone="blue">{row.provinceName}</Badge>}</div><p className="mt-1 text-sm font-bold text-[#26332F]">{row.title}</p><p className="text-xs text-[#78847F]">{row.districtName ?? "District not set"} · {formatRelative(row.createdAt)}</p></div>))}</div>
        </Card>
        <Card className="p-0"><div className="border-b border-[#F1F4F2] px-4 py-3"><h2 className="text-sm font-black text-[#26332F]">Recent searches</h2><p className="text-xs text-[#78847F]">Search demand signals; seeker identifiers are not shown.</p></div>
          <div className="space-y-2 p-3">{recentSearches.length === 0 ? <EmptyState title="No searches" description="Search activity appears here." /> : recentSearches.map((row) => (<div key={row.id} className="rounded-xl border border-[#E5EAE7] bg-white p-3"><p className="text-sm font-bold text-[#26332F]">{row.query || "Location search"}{row.propertyType ? ` · ${row.propertyType}` : ""}</p><p className="text-xs text-[#78847F]">{row.provinceCode ? `Province ${row.provinceCode}` : "Nationwide"} · {row.resultCount} results · {formatRelative(row.createdAt)}</p></div>))}</div>
        </Card>
      </div>
    </>
  );
}

export default function NationalActivityPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F8F7]" />}><Activity /></Suspense>;
}
