import { desc, eq } from "drizzle-orm";
import Link from "next/link";

import { db } from "@/db";
import { accountRequests } from "@/db/schema";
import { ensureSeeker, formatDate } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

import { PageHeader } from "../ui";
import { AccountActions, SettingsForm } from "./settings-form";

export const metadata = { title: "Settings & security" };

export default async function RenterSettingsPage() {
  const phone = await getSeekerPhone();
  if (!phone) return null;

  const [seeker, requests] = await Promise.all([
    ensureSeeker(phone),
    db.query.accountRequests.findMany({
      where: eq(accountRequests.seekerPhone, phone),
      orderBy: [desc(accountRequests.createdAt)],
      limit: 10,
    }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Account & support"
        title="Settings & security"
        description="Control alerts, manage your data and review how your renter account is protected."
        actions={
          <Link
            href="/renter/security"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Open security centre
          </Link>
        }
      />
      <div className="grid gap-4 px-4 py-5 sm:px-6 lg:grid-cols-2 lg:px-8">
        <SettingsForm
          notificationPreferences={seeker?.notificationPreferences ?? null}
        />
        <div className="space-y-4">
          <AccountActions
            requests={requests.map((item) => ({
              id: item.id,
              type: item.type,
              status: item.status,
              createdAt: item.createdAt.toISOString(),
            }))}
          />
          <div className="rounded-2xl border border-[#E5EAE7] bg-white p-4">
            <h2 className="text-sm font-black text-[#26332F]">Account summary</h2>
            <dl className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Phone</dt>
                <dd className="font-bold text-[#26332F]">{phone}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Name</dt>
                <dd className="font-bold text-[#26332F]">
                  {seeker?.fullName ?? "Not set"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Member since</dt>
                <dd className="font-bold text-[#26332F]">
                  {seeker?.createdAt ? formatDate(seeker.createdAt) : "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Free unlock credits</dt>
                <dd className="font-bold text-[#26332F]">
                  {seeker?.freeUnlockCredits ?? 0}
                </dd>
              </div>
            </dl>
            <Link
              href="/renter/profile"
              className="mt-3 inline-block text-xs font-bold text-[#087E73] hover:underline"
            >
              Edit profile details
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
