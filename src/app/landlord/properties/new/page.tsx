import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { listingDrafts } from "@/db/schema";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { PropertyWizard } from "./property-wizard";

async function NewProperty({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");

  const params = await searchParams;
  const draftId = params.draft ? String(params.draft) : null;
  let draft: {
    id: string;
    step: number;
    data: Record<string, unknown>;
  } | null = null;
  if (draftId) {
    const row = await db.query.listingDrafts.findFirst({
      where: and(
        eq(listingDrafts.id, draftId),
        eq(listingDrafts.userId, context.user.id),
      ),
      columns: { id: true, step: true, data: true },
    });
    if (row) {
      let data: Record<string, unknown> = {};
      try {
        const parsed = JSON.parse(row.data);
        if (parsed && typeof parsed === "object") {
          data = parsed as Record<string, unknown>;
        }
      } catch {
        data = {};
      }
      draft = { id: row.id, step: row.step, data };
    }
  }

  return (
    <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 xl:px-8">
      <PropertyWizard
        phone={phone}
        landlordName={context.user.fullName ?? ""}
        draft={draft}
        memberships={context.memberships.map((membership) => ({
          id: membership.organizationId,
          name: membership.organizationName,
          role: membership.role,
          status: membership.status,
        }))}
      />
    </main>
  );
}

export default function NewPropertyPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <NewProperty searchParams={searchParams} />
    </Suspense>
  );
}
