import { eq } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { db } from "@/db";
import { landlordMemberships, landlordOrganizations } from "@/db/schema";
import { hashInviteToken } from "@/lib/staff-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { AcceptInvite } from "./accept-invite";

async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const phone = await getSeekerPhone();
  const membership = await db.query.landlordMemberships.findFirst({
    where: eq(landlordMemberships.inviteTokenHash, hashInviteToken(token)),
  });

  let organizationName: string | null = null;
  let organizationId: string | null = null;
  if (membership) {
    const organization = await db.query.landlordOrganizations.findFirst({
      where: eq(landlordOrganizations.id, membership.organizationId),
      columns: { name: true },
    });
    organizationName = organization?.name ?? null;
    organizationId = membership.organizationId;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex justify-center">
          <Image
            src="/homelinka-logo.png"
            alt="HomeLinka"
            width={465}
            height={112}
            className="h-8 w-auto"
            priority
          />
        </Link>
        <div className="rounded-xl border border-[#E5EAE7] bg-white p-5 shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
            HomeLinka for landlords
          </p>
          <h1 className="mt-0.5 text-xl font-black tracking-tight text-[#26332F]">
            Representative invitation
          </h1>
          {!membership || !organizationId ? (
            <p className="mt-2 text-xs text-[#78847F]">
              This invitation is invalid or has already been used.
            </p>
          ) : membership.status !== "invited" ? (
            <p className="mt-2 text-xs text-[#78847F]">
              This invitation is no longer pending.
            </p>
          ) : !membership.inviteExpiresAt ||
            membership.inviteExpiresAt <= new Date() ? (
            <p className="mt-2 text-xs text-[#78847F]">
              This invitation has expired. Ask the owner for a new link.
            </p>
          ) : !phone ? (
            <div className="mt-2 space-y-3 text-xs text-[#78847F]">
              <p>
                Verify {membership.phoneNumber} on your account first, then
                reopen this invitation link.
              </p>
              <Link
                href="/account"
                className="inline-flex min-h-10 items-center rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62]"
              >
                Verify phone number
              </Link>
            </div>
          ) : phone !== membership.phoneNumber ? (
            <p className="mt-2 text-xs text-red-700">
              You are signed in with a different phone number. Sign in with{" "}
              {membership.phoneNumber} and reopen this link.
            </p>
          ) : (
            <AcceptInvite token={token} organizationName={organizationName} />
          )}
        </div>
      </div>
    </main>
  );
}

export default function LandlordInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-10">
          <div className="h-40 w-full max-w-md animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <InvitePage params={params} />
    </Suspense>
  );
}
