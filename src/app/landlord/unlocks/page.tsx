import { and, desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { listings, unlocks } from "@/db/schema";
import { landlordStatusLabel } from "@/lib/landlord";
import { getPermittedListings } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import {
  Badge,
  Empty,
  Panel,
  StatStrip,
  formatDate,
  formatRwf,
  statusTone,
} from "@/components/landlord/ui";

function maskPhone(phone: string | null): string {
  if (!phone) return "Hidden number";
  const digits = phone.replace(/\s+/g, "");
  if (digits.length <= 6) return `${digits.slice(0, 2)}•••`;
  return `${digits.slice(0, 4)}•••${digits.slice(-2)}`;
}

async function ContactUnlocks() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");

  const { context, listingIds } = await getPermittedListings(
    phone,
    "analytics.view",
  );
  if (!context) redirect("/landlord/onboarding");
  if (listingIds.length === 0) {
    return (
      <main className="mx-auto w-full max-w-[1100px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
            Workspace
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
            Contact unlocks
          </h1>
        </div>
        <Empty
          text="No listings available yet. Publish a property to start receiving contact unlocks."
          action={
            <Link
              href="/landlord/properties/new"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62]"
            >
              Add property
            </Link>
          }
        />
      </main>
    );
  }

  const [listingRows, unlockRows] = await Promise.all([
    db
      .select({
        id: listings.id,
        title: listings.title,
        status: listings.status,
        neighborhood: listings.neighborhood,
        viewCount: listings.viewCount,
      })
      .from(listings)
      .where(inArray(listings.id, listingIds))
      .orderBy(desc(listings.viewCount)),
    db
      .select({
        id: unlocks.id,
        listingId: unlocks.listingId,
        seekerPhone: unlocks.seekerPhone,
        amountRwf: unlocks.amountRwf,
        createdAt: unlocks.createdAt,
      })
      .from(unlocks)
      .where(
        and(
          inArray(unlocks.listingId, listingIds),
          eq(unlocks.status, "completed"),
        ),
      )
      .orderBy(desc(unlocks.createdAt)),
  ]);

  const stats = new Map<
    string,
    { count: number; revenue: number; lastUnlock: Date | null }
  >();
  for (const row of unlockRows) {
    const current = stats.get(row.listingId) ?? {
      count: 0,
      revenue: 0,
      lastUnlock: null,
    };
    current.count += 1;
    current.revenue += row.amountRwf;
    if (!current.lastUnlock || row.createdAt.getTime() > current.lastUnlock.getTime()) {
      current.lastUnlock = row.createdAt;
    }
    stats.set(row.listingId, current);
  }

  const totalViews = listingRows.reduce((sum, row) => sum + row.viewCount, 0);
  const totalRevenue = unlockRows.reduce((sum, row) => sum + row.amountRwf, 0);
  const conversion =
    totalViews > 0
      ? Math.round((unlockRows.length / totalViews) * 1000) / 10
      : 0;
  const titleById = new Map(listingRows.map((row) => [row.id, row.title]));
  const recent = unlockRows.slice(0, 20);

  return (
    <main className="mx-auto w-full max-w-[1100px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
            Workspace
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
            Contact unlocks
          </h1>
          <p className="mt-0.5 text-xs text-[#78847F]">
            Renters who paid to see your contact details. Numbers stay masked in
            this summary.
          </p>
        </div>
        <Link
          href="/landlord/analytics"
          className="text-[11px] font-bold text-[#087E73] hover:text-[#05584F]"
        >
          View performance
        </Link>
      </div>

      <StatStrip
        items={[
          { label: "Contact unlocks", value: unlockRows.length },
          { label: "Unlock revenue", value: formatRwf(totalRevenue) },
          { label: "Unlock rate", value: `${conversion}%` },
          { label: "Listings unlocked", value: stats.size },
        ]}
      />

      <Panel
        title="Unlocks by property"
        description="Which listings renters choose to contact you about."
      >
        {listingRows.length === 0 ? (
          <Empty text="No properties to show yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="text-[10px] uppercase tracking-[0.08em] text-[#9AA5A0]">
                <tr className="border-b border-[#F1F4F2]">
                  <th className="pb-2 pr-3 font-bold">Property</th>
                  <th className="pb-2 pr-3 font-bold">Status</th>
                  <th className="pb-2 pr-3 text-right font-bold">Unlocks</th>
                  <th className="pb-2 pr-3 text-right font-bold">Revenue</th>
                  <th className="pb-2 text-right font-bold">Last unlock</th>
                </tr>
              </thead>
              <tbody>
                {listingRows.map((row) => {
                  const stat = stats.get(row.id);
                  return (
                    <tr
                      key={row.id}
                      className="border-b border-[#F1F4F2] last:border-0"
                    >
                      <td className="py-2 pr-3">
                        <Link
                          href={`/landlord/properties/${row.id}`}
                          className="font-bold text-[#26332F] hover:text-[#05584F]"
                        >
                          {row.title}
                        </Link>
                        <p className="text-[10px] text-[#9AA5A0]">
                          {row.neighborhood}
                        </p>
                      </td>
                      <td className="py-2 pr-3">
                        <Badge
                          label={landlordStatusLabel(row.status)}
                          tone={statusTone(row.status)}
                        />
                      </td>
                      <td className="py-2 pr-3 text-right font-semibold tabular-nums text-[#26332F]">
                        {stat?.count ?? 0}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums text-[#05584F]">
                        {formatRwf(stat?.revenue ?? 0)}
                      </td>
                      <td className="py-2 text-right text-[#78847F]">
                        {stat?.lastUnlock ? formatDate(stat.lastUnlock) : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        title="Recent unlocks"
        description="Contact details were shared with these renters after payment."
      >
        {recent.length === 0 ? (
          <Empty text="No contact unlocks yet. Better photos and a complete listing help renters decide." />
        ) : (
          <ul className="space-y-2">
            {recent.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 border-b border-[#F1F4F2] pb-2 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#26332F]">
                    {titleById.get(row.listingId) ?? "Listing"}
                  </p>
                  <p className="text-[10px] text-[#78847F]">
                    {maskPhone(row.seekerPhone)} · {formatDate(row.createdAt, true)}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold text-[#05584F]">
                  {formatRwf(row.amountRwf)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </main>
  );
}

export default function ContactUnlocksPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-20 animate-pulse rounded-xl bg-[#E5EAE7]" />
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <ContactUnlocks />
    </Suspense>
  );
}
