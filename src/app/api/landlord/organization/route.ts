import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { landlordOrganizations } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

export async function PATCH(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const context = await getLandlordContext(phone);
  if (!context) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const ownerMembership = context.memberships.find(
    (membership) =>
      membership.role === "owner" &&
      membership.status === "active" &&
      membership.organizationStatus === "active",
  );
  if (!ownerMembership) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: { name?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim().slice(0, 120);
  if (name.length < 2) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  }

  await db
    .update(landlordOrganizations)
    .set({ name, updatedAt: new Date() })
    .where(eq(landlordOrganizations.id, ownerMembership.organizationId));

  await writeAudit({
    actor: `landlord:${phone}`,
    actorId: context.user.id,
    actorRole: "owner",
    action: "landlord.organization_renamed",
    entityType: "landlord_organization",
    entityId: ownerMembership.organizationId,
    previousValue: { name: ownerMembership.organizationName },
    newValue: { name },
  });

  return NextResponse.json({ ok: true, name });
}
