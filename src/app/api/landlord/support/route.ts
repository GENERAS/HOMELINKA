import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { supportMessages, supportTickets } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import {
  authorizeListingAction,
  getLandlordContext,
} from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

const CATEGORIES = new Set([
  "general",
  "listing",
  "payment",
  "account",
  "verification",
  "appeal",
  "technical",
]);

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

  const category = String(body.category ?? "general");
  if (!CATEGORIES.has(category)) {
    return NextResponse.json({ error: "invalid_category" }, { status: 400 });
  }
  const subject = String(body.subject ?? "").trim().slice(0, 160);
  const description = String(body.description ?? "").trim().slice(0, 4000);
  if (subject.length < 4) {
    return NextResponse.json({ error: "invalid_subject" }, { status: 400 });
  }
  if (description.length < 20) {
    return NextResponse.json(
      { error: "description_too_short" },
      { status: 400 },
    );
  }

  let listingId: string | null = null;
  if (typeof body.listingId === "string" && body.listingId) {
    const authorization = await authorizeListingAction(
      phone,
      body.listingId,
      "properties.view",
    );
    if (!authorization.allowed) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    listingId = body.listingId;
  }

  const ticketNumber = `INZU-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
  const slaDueAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const [ticket] = await db
    .insert(supportTickets)
    .values({
      ticketNumber,
      requesterPhone: phone,
      userId: context.user.id,
      listingId,
      category,
      subject,
      description,
      status: "open",
      priority: category === "payment" || category === "appeal" ? "high" : "normal",
      slaDueAt,
    })
    .returning({ id: supportTickets.id, ticketNumber: supportTickets.ticketNumber });

  await db.insert(supportMessages).values({
    ticketId: ticket.id,
    authorType: "landlord",
    authorId: context.user.id,
    body: description,
  });

  await writeAudit({
    actor: phone,
    actorId: context.user.id,
    actorRole: "landlord",
    action: "support.ticket_created",
    entityType: "support_ticket",
    entityId: ticket.id,
    newValue: { category, subject, listingId },
  });

  return NextResponse.json({
    ok: true,
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
  });
}
