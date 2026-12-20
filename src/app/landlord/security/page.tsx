import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Panel, formatDate } from "@/components/landlord/ui";

import { SignOutButton } from "./sign-out-button";

const ACTIVITY_LABELS: Record<string, string> = {
  "landlord.representative_invited": "Invited a representative",
  "landlord.representative_reinvited": "Resent an invitation",
  "landlord.representative_revoked": "Revoked team access",
  "landlord.representative_permissions_changed": "Updated team permissions",
  "landlord.representative_assigned": "Assigned a property",
  "landlord.representative_unassigned": "Unassigned a property",
  "landlord.organization_renamed": "Renamed the organization",
  "listing.submitted": "Submitted a listing",
  "listing.edited": "Edited a listing",
  "landlord.confirm": "Confirmed availability",
  "landlord.rented": "Marked a property rented",
  "landlord.vacant": "Marked a property available",
  "landlord.pause": "Paused a listing",
  "landlord.resume": "Resumed a listing",
  "landlord.renew": "Renewed a listing",
};

async function SecurityPage() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");

  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");

  const activity = await db.query.auditLogs.findMany({
    where: eq(auditLogs.actorId, context.user.id),
    orderBy: [desc(auditLogs.createdAt)],
    limit: 10,
  });

  return (
    <main className="mx-auto w-full max-w-[900px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Account
        </p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
          Security
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          Protect your account and review recent team actions.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Panel
          title="Sign-in and session"
          description="HomeLinka uses your verified phone number to sign you in."
        >
          <dl className="space-y-1.5 text-xs">
            {[
              ["Phone", context.user.phoneNumber],
              [
                "Phone verified",
                context.user.phoneVerifiedAt
                  ? formatDate(context.user.phoneVerifiedAt)
                  : "Not verified",
              ],
              ["Session length", "30 days on this browser"],
              ["Account status", context.user.status],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-[#78847F]">{label}</dt>
                <dd className="text-right font-semibold capitalize text-[#26332F]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] text-[#9AA5A0]">
            Signing out ends the session on this browser only. If you use a
            shared device, sign out before leaving.
          </p>
          <div className="mt-3">
            <SignOutButton />
          </div>
        </Panel>

        <Panel
          title="Account protection"
          description="Verification and support options."
        >
          <ul className="space-y-2 text-xs text-[#5C6964]">
            <li className="rounded-lg bg-[#F7F8F7] px-3 py-2">
              Keep your phone number active. It is required to sign in and to
              receive renter contact unlocks.
            </li>
            <li className="rounded-lg bg-[#F7F8F7] px-3 py-2">
              Complete identity and property verification so renters know your
              listings are genuine.
            </li>
            <li className="rounded-lg bg-[#F7F8F7] px-3 py-2">
              Review team permissions regularly and revoke access when a
              representative stops working with you.
            </li>
          </ul>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold text-[#087E73]">
            <Link href="/landlord/verification">Verification</Link>
            <Link href="/landlord/team">My team</Link>
            <Link href="/landlord/support">Contact support</Link>
          </div>
        </Panel>
      </div>

      <Panel
        title="Recent account activity"
        description="Actions recorded against your account."
      >
        {activity.length === 0 ? (
          <p className="text-xs text-[#78847F]">
            No account activity recorded yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {activity.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] pb-2 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#26332F]">
                    {ACTIVITY_LABELS[entry.action] ??
                      entry.action.replaceAll(/[._]/g, " ")}
                  </p>
                  <p className="text-[10px] text-[#78847F]">
                    {entry.actorRole ?? "member"}
                  </p>
                </div>
                <time className="shrink-0 text-[10px] text-[#9AA5A0]">
                  {formatDate(entry.createdAt, true)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </main>
  );
}

export default function LandlordSecurityPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <SecurityPage />
    </Suspense>
  );
}
