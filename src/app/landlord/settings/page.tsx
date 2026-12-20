import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Panel, formatDate } from "@/components/landlord/ui";

import { SettingsForm } from "./settings-form";

async function SettingsPage() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");

  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");
  const organization = context.memberships.find(
    (membership) =>
      membership.role === "owner" &&
      membership.status === "active" &&
      membership.organizationStatus === "active",
  ) ?? context.memberships[0];

  return (
    <main className="mx-auto w-full max-w-[900px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Account
        </p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          Your personal details and how HomeLinka contacts you.
        </p>
      </div>

      <Panel
        title="Personal details"
        description="These details appear on invitations and your workspace."
      >
        <SettingsForm
          fullName={context.user.fullName ?? ""}
          email={context.user.email ?? ""}
          preferredLanguage={context.user.preferredLanguage ?? "rw"}
          contactPreference={context.user.contactPreference ?? "phone"}
        />
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2">
        <Panel title="Account details">
          <dl className="space-y-1.5 text-xs">
            {[
              ["Phone", context.user.phoneNumber],
              [
                "Phone verified",
                context.user.phoneVerifiedAt
                  ? formatDate(context.user.phoneVerifiedAt)
                  : "Not verified",
              ],
              ["Organization", organization?.organizationName ?? "-"],
              ["Member since", formatDate(context.user.createdAt)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-[#78847F]">{label}</dt>
                <dd className="text-right font-semibold text-[#26332F]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] text-[#9AA5A0]">
            Your phone number is used for sign-in and renter contact. Contact
            support to change it.
          </p>
        </Panel>

        <Panel title="Notifications">
          <p className="text-xs text-[#5C6964]">
            Listing reviews, availability reminders, and team changes appear in
            your notifications inbox.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold text-[#087E73]">
            <Link href="/landlord/notifications">Open notifications</Link>
            <Link href="/landlord/support">Contact support</Link>
          </div>
        </Panel>
      </div>
    </main>
  );
}

export default function LandlordSettingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <SettingsPage />
    </Suspense>
  );
}
