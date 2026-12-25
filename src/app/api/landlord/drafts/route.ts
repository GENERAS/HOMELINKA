import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listingDrafts } from "@/db/schema";
import {
  authorizeOrganizationCreate,
  getLandlordContext,
} from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }
  const context = await getLandlordContext(phone);
  if (!context) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const data = body.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json({ error: "invalid_data" }, { status: 400 });
  }
  const serialized = JSON.stringify(data);
  if (serialized.length > 250_000) {
    return NextResponse.json({ error: "draft_too_large" }, { status: 413 });
  }
  const step = Math.min(10, Math.max(1, Number(body.step) || 1));
  const requestedOrg =
    typeof body.organizationId === "string"
      ? body.organizationId
      : typeof (data as Record<string, unknown>).organizationId === "string"
        ? String((data as Record<string, unknown>).organizationId)
        : null;
  const active = context.memberships.filter(
    (membership) => membership.status === "active",
  );
  const organization =
    active.find((membership) => membership.organizationId === requestedOrg) ??
    active.find((membership) => membership.role === "owner") ??
    active[0];
  if (!organization) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const authorized = await authorizeOrganizationCreate(
    phone,
    organization.organizationId,
  );
  if (!authorized.allowed) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const draftId =
    typeof body.draftId === "string" && body.draftId ? body.draftId : null;
  if (draftId) {
    const existing = await db.query.listingDrafts.findFirst({
      where: and(
        eq(listingDrafts.id, draftId),
        eq(listingDrafts.userId, context.user.id),
      ),
      columns: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    await db
      .update(listingDrafts)
      .set({
        organizationId: organization.organizationId,
        step,
        data: serialized,
        updatedAt: new Date(),
      })
      .where(eq(listingDrafts.id, existing.id));
    return NextResponse.json({ ok: true, id: existing.id });
  }

  const [row] = await db
    .insert(listingDrafts)
    .values({
      userId: context.user.id,
      organizationId: organization.organizationId,
      step,
      data: serialized,
    })
    .returning({ id: listingDrafts.id });
  return NextResponse.json({ ok: true, id: row.id }, { status: 201 });
}
