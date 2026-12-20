import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  listings,
  notifications,
  staff,
  supportMessages,
  supportTickets,
  users,
} from "@/db/schema";
import { writeStaffAudit } from "@/lib/audit";
import {
  normalizeSupportPriority,
  normalizeSupportStatus,
  supportTicketInScope,
} from "@/lib/support";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

type TicketRecord = typeof supportTickets.$inferSelect;
type ListingRecord = typeof listings.$inferSelect;

const FINAL_STATUSES = ["resolved", "closed"];
const ALLOWED_STATUSES = ["open", "in_progress", "waiting", "resolved", "closed"];
const ALLOWED_PRIORITIES = ["low", "normal", "high", "urgent"];
const ASSIGNABLE_ROLES = ["support", "operations", "admin", "superadmin"];

function isFinal(status: string): boolean {
  return FINAL_STATUSES.includes(normalizeSupportStatus(status));
}

async function notifyRequester(
  target: {
    ticket: TicketRecord;
    listing: ListingRecord | null;
  },
  type: string,
  title: string,
  body: string,
) {
  await db.insert(notifications).values({
    userId: target.ticket.userId,
    phoneNumber: target.ticket.requesterPhone,
    type,
    title,
    body: body.slice(0, 500),
    listingId: target.listing?.id ?? null,
    href: "/landlord/support",
  });
}

export async function POST(req: Request) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const can = (permission: Parameters<typeof sessionCan>[1]) =>
    sessionCan(session, permission);
  const forbidden = () =>
    NextResponse.json({ error: "forbidden" }, { status: 403 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const type = String(body.type ?? "");
  const ticketId = String(body.ticketId ?? "");
  if (!ticketId) {
    return NextResponse.json({ error: "ticket_required" }, { status: 400 });
  }

  const rows = await db
    .select({
      ticket: supportTickets,
      listing: listings,
      user: users,
    })
    .from(supportTickets)
    .leftJoin(listings, eq(supportTickets.listingId, listings.id))
    .leftJoin(users, eq(supportTickets.userId, users.id))
    .where(eq(supportTickets.id, ticketId))
    .limit(1);

  const target = rows[0];
  if (!target) {
    return NextResponse.json({ error: "ticket_not_found" }, { status: 404 });
  }

  const inScope = await supportTicketInScope(session, {
    listingId: target.ticket.listingId,
    userId: target.ticket.userId,
    listingProvinceCode: target.listing?.provinceCode ?? null,
    listingDistrictCode: target.listing?.districtCode ?? null,
  });
  if (!inScope) return forbidden();

  const current = target.ticket;
  const currentStatus = normalizeSupportStatus(current.status);
  const now = new Date();

  switch (type) {
    case "claim": {
      if (!can("support.assign")) return forbidden();
      if (isFinal(currentStatus)) {
        return NextResponse.json({ error: "ticket_closed" }, { status: 400 });
      }
      if (
        current.assignedStaffId &&
        current.assignedStaffId !== session.staffId
      ) {
        return NextResponse.json(
          { error: "assigned_to_another_agent" },
          { status: 409 },
        );
      }
      await db
        .update(supportTickets)
        .set({
          assignedStaffId: session.staffId,
          status: "in_progress",
          updatedAt: now,
        })
        .where(eq(supportTickets.id, ticketId));
      await writeStaffAudit(session, {
        action: "support.claim",
        entityType: "support_ticket",
        entityId: ticketId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        metadata: { previousStatus: currentStatus },
      });
      return NextResponse.json({ ok: true });
    }

    case "release": {
      if (!can("support.assign")) return forbidden();
      if (
        current.assignedStaffId &&
        current.assignedStaffId !== session.staffId
      ) {
        return NextResponse.json(
          { error: "assigned_to_another_agent" },
          { status: 409 },
        );
      }
      await db
        .update(supportTickets)
        .set({
          assignedStaffId: null,
          status: currentStatus === "waiting" ? "waiting" : "open",
          updatedAt: now,
        })
        .where(eq(supportTickets.id, ticketId));
      await writeStaffAudit(session, {
        action: "support.release",
        entityType: "support_ticket",
        entityId: ticketId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        metadata: { previousStatus: currentStatus },
      });
      return NextResponse.json({ ok: true });
    }

    case "assign": {
      if (!can("support.assign")) return forbidden();
      if (isFinal(currentStatus)) {
        return NextResponse.json({ error: "ticket_closed" }, { status: 400 });
      }
      const staffId = body.staffId ? String(body.staffId) : null;
      let assignee: { id: string; name: string; role: string } | null = null;
      if (staffId) {
        const member = await db.query.staff.findFirst({
          where: eq(staff.id, staffId),
          columns: { id: true, name: true, role: true, isActive: true },
        });
        if (
          !member ||
          !member.isActive ||
          !ASSIGNABLE_ROLES.includes(member.role)
        ) {
          return NextResponse.json(
            { error: "invalid_assignee" },
            { status: 400 },
          );
        }
        assignee = { id: member.id, name: member.name, role: member.role };
      }
      await db
        .update(supportTickets)
        .set({
          assignedStaffId: assignee?.id ?? null,
          status: assignee
            ? currentStatus === "waiting"
              ? "waiting"
              : "in_progress"
            : "open",
          updatedAt: now,
        })
        .where(eq(supportTickets.id, ticketId));
      await writeStaffAudit(session, {
        action: "support.assign",
        entityType: "support_ticket",
        entityId: ticketId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        metadata: {
          assignee: assignee?.name ?? "unassigned",
          assigneeRole: assignee?.role ?? null,
          previousStatus: currentStatus,
        },
      });
      return NextResponse.json({ ok: true });
    }

    case "reply": {
      if (!can("support.reply")) return forbidden();
      const message = String(body.message ?? "").trim().slice(0, 4000);
      if (message.length === 0) {
        return NextResponse.json({ error: "message_required" }, { status: 400 });
      }
      const internal = Boolean(body.internal);
      await db.insert(supportMessages).values({
        ticketId,
        authorType: "staff",
        authorId: session.staffId ?? "bootstrap-owner",
        body: message,
        isInternal: internal,
      });

      const nextStatus = internal
        ? isFinal(currentStatus)
          ? currentStatus
          : "in_progress"
        : isFinal(currentStatus)
          ? "open"
          : "waiting";
      await db
        .update(supportTickets)
        .set({
          status: nextStatus,
          closedAt: ["resolved", "closed"].includes(nextStatus)
            ? current.closedAt ?? now
            : null,
          updatedAt: now,
        })
        .where(eq(supportTickets.id, ticketId));

      if (!internal) {
        await notifyRequester(
          { ticket: current, listing: target.listing ?? null },
          "support_reply",
          "Support replied to your ticket",
          message,
        );
      }

      await writeStaffAudit(session, {
        action: internal ? "support.internal_note" : "support.reply",
        entityType: "support_ticket",
        entityId: ticketId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        metadata: {
          internal: String(internal),
          previousStatus: currentStatus,
          nextStatus,
        },
      });
      return NextResponse.json({ ok: true });
    }

    case "status": {
      if (!can("support.resolve") && !can("support.assign")) {
        return forbidden();
      }
      const status = normalizeSupportStatus(String(body.status ?? ""));
      if (!ALLOWED_STATUSES.includes(status)) {
        return NextResponse.json({ error: "invalid_status" }, { status: 400 });
      }
      const resolution = String(body.resolution ?? "").trim().slice(0, 2000);
      if (["resolved", "closed"].includes(status) && resolution.length < 3) {
        return NextResponse.json(
          { error: "resolution_required" },
          { status: 400 },
        );
      }

      await db
        .update(supportTickets)
        .set({
          status,
          resolution:
            ["resolved", "closed"].includes(status) && resolution
              ? resolution
              : current.resolution,
          closedAt: ["resolved", "closed"].includes(status)
            ? current.closedAt ?? now
            : null,
          updatedAt: now,
        })
        .where(eq(supportTickets.id, ticketId));

      if (["resolved", "closed"].includes(status)) {
        await notifyRequester(
          { ticket: current, listing: target.listing ?? null },
          status === "resolved" ? "support_resolved" : "support_closed",
          status === "resolved"
            ? "Your support ticket was resolved"
            : "Your support ticket was closed",
          resolution || "The support team marked this ticket as complete.",
        );
      } else if (current.closedAt) {
        await notifyRequester(
          { ticket: current, listing: target.listing ?? null },
          "support_reopened",
          "Your support ticket was reopened",
          "The support team reopened your ticket for further review.",
        );
      }

      await writeStaffAudit(session, {
        action: "support.status",
        entityType: "support_ticket",
        entityId: ticketId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        reason: resolution || null,
        metadata: { status, previousStatus: currentStatus },
      });
      return NextResponse.json({ ok: true });
    }

    case "priority": {
      if (!can("support.assign") && !can("support.resolve")) {
        return forbidden();
      }
      const priority = normalizeSupportPriority(
        String(body.priority ?? ""),
      );
      if (!ALLOWED_PRIORITIES.includes(priority)) {
        return NextResponse.json({ error: "invalid_priority" }, { status: 400 });
      }
      await db
        .update(supportTickets)
        .set({ priority, updatedAt: now })
        .where(eq(supportTickets.id, ticketId));
      await writeStaffAudit(session, {
        action: "support.priority",
        entityType: "support_ticket",
        entityId: ticketId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        metadata: {
          priority,
          previousPriority: current.priority,
        },
      });
      return NextResponse.json({ ok: true });
    }

    default:
      break;
  }

  return NextResponse.json({ error: "invalid_action" }, { status: 400 });
}
