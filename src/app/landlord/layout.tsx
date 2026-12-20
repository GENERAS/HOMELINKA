import { and, count, eq, isNull } from "drizzle-orm";
import { Suspense, type ReactNode } from "react";

import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { LandlordShell } from "./landlord-shell";

async function ShellFrame({ children }: { children: ReactNode }) {
  const phone = await getSeekerPhone();
  const context = phone ? await getLandlordContext(phone) : null;

  let unread = 0;
  if (context) {
    const [row] = await db
      .select({ n: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, context.user.id),
          isNull(notifications.readAt),
        ),
      );
    unread = Number(row?.n ?? 0);
  }

  const memberships = context?.memberships ?? [];
  const ownerMembership = memberships.find(
    (membership) =>
      membership.role === "owner" &&
      membership.status === "active" &&
      membership.organizationStatus === "active",
  );
  const activeMemberships = memberships.filter(
    (membership) =>
      membership.status === "active" &&
      membership.organizationStatus === "active",
  );
  const hasOwner = activeMemberships.some(
    (membership) => membership.role === "owner",
  );
  const isRepresentative =
    !hasOwner &&
    activeMemberships.some((membership) => membership.role === "representative");

  return (
    <LandlordShell
      organizationName={
        ownerMembership?.organizationName ??
        activeMemberships[0]?.organizationName ??
        memberships[0]?.organizationName ??
        null
      }
      userName={context?.user.fullName ?? null}
      isRepresentative={isRepresentative}
      unread={unread}
    >
      {children}
    </LandlordShell>
  );
}

export default function LandlordLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F8F7]" />}>
      <ShellFrame>{children}</ShellFrame>
    </Suspense>
  );
}
