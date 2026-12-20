import Link from "next/link";

import { ensureSeeker, formatDate } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

import { PageHeader } from "../ui";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "My profile" };

export default async function RenterProfilePage() {
  const phone = await getSeekerPhone();
  if (!phone) return null;
  const seeker = await ensureSeeker(phone);

  return (
    <>
      <PageHeader
        eyebrow="Account & support"
        title="My profile"
        description="Keep your details current so landlords and support can reach you, and tell us what you are looking for."
        actions={
          <Link
            href="/renter/settings"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Notification settings
          </Link>
        }
      />
      <div className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5EAE7] bg-white p-4">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#E8F5F2] text-lg font-black text-[#05584F]">
            {(seeker?.fullName?.trim()[0] ?? "R").toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-black text-[#26332F]">
              {seeker?.fullName ?? "Renter"}
            </p>
            <p className="text-[11px] text-[#78847F]">
              {phone} · Joined{" "}
              {seeker?.createdAt ? formatDate(seeker.createdAt) : "recently"}
            </p>
          </div>
          <span className="ml-auto rounded-full bg-[#F1F4F2] px-3 py-1 text-[10px] font-bold text-[#5C6964]">
            {seeker?.freeUnlockCredits ?? 0} free unlock credits
          </span>
        </div>

        <ProfileForm
          phone={phone}
          fullName={seeker?.fullName ?? ""}
          email={seeker?.email ?? ""}
          photoUrl={seeker?.profilePhotoUrl ?? ""}
          language={seeker?.preferredLanguage ?? "rw"}
          contactPreference={seeker?.contactPreference ?? "phone"}
          rentalPreferences={seeker?.rentalPreferences ?? null}
        />
      </div>
    </>
  );
}
