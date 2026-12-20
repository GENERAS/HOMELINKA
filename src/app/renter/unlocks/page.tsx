import { and, desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";

import { db } from "@/db";
import { listings, seekers, unlocks } from "@/db/schema";
import { formatDate, formatRwf } from "@/lib/renter";
import { toWhatsAppNumber } from "@/lib/phone";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Badge, Card, EmptyState, PageHeader } from "../ui";

export const metadata = { title: "My contact unlocks" };

const PAYMENT_LABELS: Record<string, string> = {
  mtn_momo: "MTN MoMo",
  airtel_money: "Airtel Money",
  free_credit: "Free credit",
};

const STATUS_TONE: Record<string, "teal" | "amber" | "coral" | "gray"> = {
  available: "teal",
  rented: "coral",
  under_review: "amber",
  expired: "amber",
  confirmation_required: "amber",
};

export default async function ContactUnlocksPage() {
  const phone = await getSeekerPhone();
  if (!phone) return null;

  const [seeker, items, pending] = await Promise.all([
    db.query.seekers.findFirst({
      where: eq(seekers.phoneNumber, phone),
      columns: { freeUnlockCredits: true, isBlocked: true },
    }),
    db
      .select({
        unlockId: unlocks.id,
        listingId: listings.id,
        title: listings.title,
        villageName: listings.villageName,
        sectorName: listings.sectorName,
        districtName: listings.districtName,
        landlordName: listings.landlordName,
        landlordPhone: listings.landlordPhone,
        directions: listings.hiddenDirections,
        listingStatus: listings.status,
        rentRwf: listings.rentRwf,
        amountRwf: unlocks.amountRwf,
        paymentMethod: unlocks.paymentMethod,
        reference: unlocks.gatewayReference,
        unlockedAt: unlocks.createdAt,
        paidAt: unlocks.paidAt,
      })
      .from(unlocks)
      .innerJoin(listings, eq(unlocks.listingId, listings.id))
      .where(
        and(eq(unlocks.seekerPhone, phone), eq(unlocks.status, "completed")),
      )
      .orderBy(desc(unlocks.createdAt)),
    db.query.unlocks.findMany({
      where: and(
        eq(unlocks.seekerPhone, phone),
        inArray(unlocks.status, ["pending"]),
      ),
      columns: { id: true, listingId: true, createdAt: true },
    }),
  ]);

  const pendingListings =
    pending.length > 0
      ? await db.query.listings.findMany({
          where: inArray(
            listings.id,
            pending.map((item) => item.listingId),
          ),
          columns: { id: true, title: true },
        })
      : [];

  return (
    <>
      <PageHeader
        eyebrow="My rental journey"
        title="My contact unlocks"
        description="Every landlord contact you have paid for stays here. You never pay twice for the same home."
        actions={
          <div className="flex items-center gap-2 text-xs font-bold">
            <Badge tone="teal">{items.length} unlocked</Badge>
            <Badge tone="gray">{seeker?.freeUnlockCredits ?? 0} free credits</Badge>
          </div>
        }
      />

      <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        {seeker?.isBlocked && (
          <p className="rounded-xl bg-[#FDECE8] px-3 py-2 text-xs font-semibold text-[#B83824]">
            Your account is restricted. Contact support before unlocking more
            contacts.
          </p>
        )}

        {pending.length > 0 && (
          <Card className="border-[#F2D9A6] bg-[#FFF9EE]">
            <p className="text-xs font-black text-[#8A5A00]">
              {pending.length} payment{pending.length === 1 ? "" : "s"} awaiting
              confirmation
            </p>
            <ul className="mt-1 space-y-0.5 text-xs text-[#8A5A00]">
              {pending.map((item) => {
                const listing = pendingListings.find(
                  (row) => row.id === item.listingId,
                );
                return (
                  <li key={item.id}>
                    {listing?.title ?? "Property"} · started{" "}
                    {formatDate(item.createdAt)}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}

        {items.length === 0 ? (
          <EmptyState
            title="No contacts unlocked yet"
            description="When you unlock a landlord contact, their name, phone number and directions stay available here."
            actionHref="/renter/find"
            actionLabel="Find a home to unlock"
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((item) => {
              const area = [item.villageName, item.sectorName, item.districtName]
                .filter(Boolean)
                .join(", ");
              return (
                <Card key={item.unlockId}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/listings/${item.listingId}`}
                        className="block truncate text-sm font-black text-[#26332F] hover:text-[#087E73]"
                      >
                        {item.title}
                      </Link>
                      <p className="truncate text-[11px] text-[#78847F]">{area}</p>
                    </div>
                    <Badge tone={STATUS_TONE[item.listingStatus] ?? "gray"}>
                      {item.listingStatus.replaceAll("_", " ")}
                    </Badge>
                  </div>

                  <div className="mt-3 rounded-xl bg-[#F7F8F7] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#9AA5A0]">
                      Landlord
                    </p>
                    <p className="text-sm font-bold text-[#26332F]">
                      {item.landlordName ?? "Landlord"}
                    </p>
                    <p className="text-sm font-semibold text-[#087E73]">
                      {item.landlordPhone}
                    </p>
                    {item.directions && (
                      <p className="mt-1 whitespace-pre-line text-[11px] leading-5 text-[#5C6964]">
                        {item.directions}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <a
                      href={`https://wa.me/${toWhatsAppNumber(item.landlordPhone)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={`tel:${item.landlordPhone}`}
                      className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] px-3 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
                    >
                      Call
                    </a>
                    <Link
                      href={`/renter/reports?listing=${item.listingId}`}
                      className="inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-bold text-[#78847F] hover:text-[#B83824]"
                    >
                      Report issue
                    </Link>
                    <span className="ml-auto text-[10px] text-[#9AA5A0]">
                      {formatRwf(item.amountRwf)} ·{" "}
                      {PAYMENT_LABELS[item.paymentMethod] ?? item.paymentMethod}
                    </span>
                  </div>
                  <p className="mt-2 text-[10px] text-[#9AA5A0]">
                    Unlocked {formatDate(item.paidAt ?? item.unlockedAt)}
                    {item.reference ? ` · Ref ${item.reference}` : ""}
                  </p>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
