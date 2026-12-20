import { desc, eq, inArray, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  auditLogs,
  investigationCases,
  landlordOrganizations,
  listings,
  moderationCases,
  refundRequests,
  reports,
  staff,
  supportTickets,
  unlocks,
  users,
  verificationCases,
} from "@/db/schema";
import { hasNationalScope, listingScopeCondition } from "@/lib/access-scope";
import { getStaffSession, sessionCan } from "@/lib/staff-auth";

type Column = { key: string; label: string };
type ExportPayload = {
  name: string;
  columns: Column[];
  rows: Record<string, unknown>[];
};

function csvCell(value: unknown): string {
  if (value == null) return "";
  const text =
    value instanceof Date ? value.toISOString() : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function toCsv(payload: ExportPayload): string {
  const header = payload.columns.map((column) => csvCell(column.label)).join(",");
  const body = payload.rows.map((row) =>
    payload.columns.map((column) => csvCell(row[column.key])).join(","),
  );
  return [header, ...body].join("\r\n");
}

export async function GET(request: Request) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const national = hasNationalScope(session);
  const type = new URL(request.url).searchParams.get("type") ?? "";
  const scope = listingScopeCondition(session);

  let payload: ExportPayload | null = null;

  if (type === "users" && national && sessionCan(session, "users.view")) {
    const rows = await db
      .select({
        id: users.id,
        phoneNumber: users.phoneNumber,
        fullName: users.fullName,
        email: users.email,
        status: users.status,
        adminNotes: users.adminNotes,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(5000);
    payload = {
      name: "users",
      columns: [
        { key: "id", label: "ID" },
        { key: "phoneNumber", label: "Phone" },
        { key: "fullName", label: "Name" },
        { key: "email", label: "Email" },
        { key: "status", label: "Status" },
        { key: "adminNotes", label: "Admin notes" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (
    type === "landlords" &&
    national &&
    sessionCan(session, "users.view")
  ) {
    const rows = await db
      .select({
        organizationId: landlordOrganizations.id,
        name: landlordOrganizations.name,
        ownerName: users.fullName,
        ownerPhone: users.phoneNumber,
        status: landlordOrganizations.status,
        createdAt: landlordOrganizations.createdAt,
      })
      .from(landlordOrganizations)
      .innerJoin(users, eq(landlordOrganizations.ownerUserId, users.id))
      .orderBy(desc(landlordOrganizations.createdAt))
      .limit(5000);
    payload = {
      name: "landlords",
      columns: [
        { key: "organizationId", label: "Organization ID" },
        { key: "name", label: "Organization" },
        { key: "ownerName", label: "Owner" },
        { key: "ownerPhone", label: "Owner phone" },
        { key: "status", label: "Status" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "properties" && sessionCan(session, "properties.view")) {
    const rows = await db
      .select({
        id: listings.id,
        title: listings.title,
        neighborhood: listings.neighborhood,
        districtName: listings.districtName,
        propertyType: listings.propertyType,
        rentRwf: listings.rentRwf,
        status: listings.status,
        landlordName: listings.landlordName,
        landlordPhone: listings.landlordPhone,
        isFeatured: listings.isFeatured,
        flagged: listings.flagged,
        viewCount: listings.viewCount,
        propertyVerifiedAt: listings.propertyVerifiedAt,
        identityVerifiedAt: listings.identityVerifiedAt,
        createdAt: listings.createdAt,
      })
      .from(listings)
      .where(scope)
      .orderBy(desc(listings.createdAt))
      .limit(10000);
    payload = {
      name: "properties",
      columns: [
        { key: "id", label: "ID" },
        { key: "title", label: "Title" },
        { key: "neighborhood", label: "Sector" },
        { key: "districtName", label: "District" },
        { key: "propertyType", label: "Type" },
        { key: "rentRwf", label: "Rent RWF" },
        { key: "status", label: "Status" },
        { key: "landlordName", label: "Landlord" },
        { key: "landlordPhone", label: "Landlord phone" },
        { key: "isFeatured", label: "Featured" },
        { key: "flagged", label: "Flagged" },
        { key: "viewCount", label: "Views" },
        { key: "propertyVerifiedAt", label: "Property verified" },
        { key: "identityVerifiedAt", label: "Identity verified" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "reports" && sessionCan(session, "properties.view")) {
    const rows = await db
      .select({
        id: reports.id,
        listingId: reports.listingId,
        listingTitle: listings.title,
        seekerPhone: reports.seekerPhone,
        reason: reports.reason,
        adminStatus: reports.adminStatus,
        createdAt: reports.createdAt,
      })
      .from(reports)
      .innerJoin(listings, eq(reports.listingId, listings.id))
      .where(scope)
      .orderBy(desc(reports.createdAt))
      .limit(10000);
    payload = {
      name: "reports",
      columns: [
        { key: "id", label: "ID" },
        { key: "listingId", label: "Listing ID" },
        { key: "listingTitle", label: "Listing" },
        { key: "seekerPhone", label: "Seeker phone" },
        { key: "reason", label: "Reason" },
        { key: "adminStatus", label: "Status" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "moderation" && sessionCan(session, "properties.view")) {
    const rows = await db
      .select({
        id: moderationCases.id,
        listingId: moderationCases.listingId,
        listingTitle: listings.title,
        status: moderationCases.status,
        reason: moderationCases.reason,
        notes: moderationCases.notes,
        assignedName: staff.name,
        createdAt: moderationCases.createdAt,
      })
      .from(moderationCases)
      .innerJoin(listings, eq(moderationCases.listingId, listings.id))
      .leftJoin(staff, eq(moderationCases.assignedStaffId, staff.id))
      .where(scope)
      .orderBy(desc(moderationCases.createdAt))
      .limit(10000);
    payload = {
      name: "moderation",
      columns: [
        { key: "id", label: "ID" },
        { key: "listingId", label: "Listing ID" },
        { key: "listingTitle", label: "Listing" },
        { key: "status", label: "Status" },
        { key: "reason", label: "Reason" },
        { key: "notes", label: "Notes" },
        { key: "assignedName", label: "Assigned" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "verification" && sessionCan(session, "verification.view")) {
    const rows = await db
      .select({
        id: verificationCases.id,
        listingId: verificationCases.listingId,
        listingTitle: listings.title,
        subjectType: verificationCases.subjectType,
        status: verificationCases.status,
        assignedName: staff.name,
        evidenceSummary: verificationCases.evidenceSummary,
        decisionReason: verificationCases.decisionReason,
        createdAt: verificationCases.createdAt,
      })
      .from(verificationCases)
      .leftJoin(listings, eq(verificationCases.listingId, listings.id))
      .leftJoin(staff, eq(verificationCases.assignedStaffId, staff.id))
      .where(scope)
      .orderBy(desc(verificationCases.createdAt))
      .limit(10000);
    payload = {
      name: "verification",
      columns: [
        { key: "id", label: "ID" },
        { key: "listingId", label: "Listing ID" },
        { key: "listingTitle", label: "Listing" },
        { key: "subjectType", label: "Subject" },
        { key: "status", label: "Status" },
        { key: "assignedName", label: "Assigned" },
        { key: "evidenceSummary", label: "Evidence" },
        { key: "decisionReason", label: "Decision reason" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "support" && sessionCan(session, "support.view")) {
    const rows = await db
      .select({
        id: supportTickets.id,
        ticketNumber: supportTickets.ticketNumber,
        requesterPhone: supportTickets.requesterPhone,
        category: supportTickets.category,
        subject: supportTickets.subject,
        status: supportTickets.status,
        priority: supportTickets.priority,
        assignedName: staff.name,
        listingTitle: listings.title,
        createdAt: supportTickets.createdAt,
      })
      .from(supportTickets)
      .leftJoin(listings, eq(supportTickets.listingId, listings.id))
      .leftJoin(staff, eq(supportTickets.assignedStaffId, staff.id))
      .where(scope)
      .orderBy(desc(supportTickets.createdAt))
      .limit(10000);
    payload = {
      name: "support",
      columns: [
        { key: "id", label: "ID" },
        { key: "ticketNumber", label: "Ticket" },
        { key: "requesterPhone", label: "Requester phone" },
        { key: "category", label: "Category" },
        { key: "subject", label: "Subject" },
        { key: "status", label: "Status" },
        { key: "priority", label: "Priority" },
        { key: "assignedName", label: "Assigned" },
        { key: "listingTitle", label: "Listing" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "payments" && sessionCan(session, "payments.view")) {
    const rows = await db
      .select({
        id: unlocks.id,
        seekerPhone: unlocks.seekerPhone,
        listingTitle: listings.title,
        amountRwf: unlocks.amountRwf,
        paymentMethod: unlocks.paymentMethod,
        gatewayReference: unlocks.gatewayReference,
        status: unlocks.status,
        providerStatus: unlocks.providerStatus,
        createdAt: unlocks.createdAt,
      })
      .from(unlocks)
      .innerJoin(listings, eq(unlocks.listingId, listings.id))
      .where(scope)
      .orderBy(desc(unlocks.createdAt))
      .limit(10000);
    payload = {
      name: "payments",
      columns: [
        { key: "id", label: "ID" },
        { key: "seekerPhone", label: "Seeker phone" },
        { key: "listingTitle", label: "Listing" },
        { key: "amountRwf", label: "Amount RWF" },
        { key: "paymentMethod", label: "Method" },
        { key: "gatewayReference", label: "Reference" },
        { key: "status", label: "Status" },
        { key: "providerStatus", label: "Provider status" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "refunds" && sessionCan(session, "refunds.view")) {
    const rows = await db
      .select({
        id: refundRequests.id,
        requesterPhone: refundRequests.requesterPhone,
        listingTitle: listings.title,
        amountRwf: refundRequests.amountRwf,
        reason: refundRequests.reason,
        status: refundRequests.status,
        decisionReason: refundRequests.decisionReason,
        createdAt: refundRequests.createdAt,
      })
      .from(refundRequests)
      .leftJoin(listings, eq(refundRequests.listingId, listings.id))
      .where(scope)
      .orderBy(desc(refundRequests.createdAt))
      .limit(10000);
    payload = {
      name: "refunds",
      columns: [
        { key: "id", label: "ID" },
        { key: "requesterPhone", label: "Requester phone" },
        { key: "listingTitle", label: "Listing" },
        { key: "amountRwf", label: "Amount RWF" },
        { key: "reason", label: "Reason" },
        { key: "status", label: "Status" },
        { key: "decisionReason", label: "Decision reason" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "staff" && national && sessionCan(session, "staff.view")) {
    const rows = await db
      .select({
        id: staff.id,
        name: staff.name,
        identifier: staff.identifier,
        role: staff.role,
        adminLevel: staff.adminLevel,
        department: staff.department,
        isActive: staff.isActive,
        invitationStatus: staff.invitationStatus,
        mfaEnabled: staff.mfaEnabled,
        lastLoginAt: staff.lastLoginAt,
        createdAt: staff.createdAt,
      })
      .from(staff)
      .orderBy(staff.name)
      .limit(5000);
    payload = {
      name: "staff",
      columns: [
        { key: "id", label: "ID" },
        { key: "name", label: "Name" },
        { key: "identifier", label: "Identifier" },
        { key: "role", label: "Role" },
        { key: "adminLevel", label: "Level" },
        { key: "department", label: "Department" },
        { key: "isActive", label: "Active" },
        { key: "invitationStatus", label: "Invitation" },
        { key: "mfaEnabled", label: "MFA" },
        { key: "lastLoginAt", label: "Last login" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (type === "audit" && sessionCan(session, "audit.view")) {
    const provinceCodes = session.scopes
      .filter((item) => item.level === "province")
      .map((item) => item.provinceCode);
    const districtCodes = session.scopes
      .filter((item) => item.level === "district" && item.districtCode != null)
      .map((item) => item.districtCode as number);
    const auditWhere = national
      ? undefined
      : provinceCodes.length || districtCodes.length
        ? or(
            provinceCodes.length
              ? inArray(auditLogs.scopeProvince, provinceCodes)
              : undefined,
            districtCodes.length
              ? inArray(auditLogs.scopeDistrict, districtCodes)
              : undefined,
          )
        : sql`false`;
    const rows = await db
      .select({
        id: auditLogs.id,
        actor: auditLogs.actor,
        actorRole: auditLogs.actorRole,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        result: auditLogs.result,
        reason: auditLogs.reason,
        metadata: auditLogs.metadata,
        scopeProvince: auditLogs.scopeProvince,
        scopeDistrict: auditLogs.scopeDistrict,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(auditWhere)
      .orderBy(desc(auditLogs.createdAt))
      .limit(10000);
    payload = {
      name: "audit",
      columns: [
        { key: "id", label: "ID" },
        { key: "createdAt", label: "When" },
        { key: "actor", label: "Actor" },
        { key: "actorRole", label: "Actor role" },
        { key: "action", label: "Action" },
        { key: "entityType", label: "Entity type" },
        { key: "entityId", label: "Entity ID" },
        { key: "result", label: "Result" },
        { key: "reason", label: "Reason" },
        { key: "metadata", label: "Metadata" },
        { key: "scopeProvince", label: "Scope province" },
        { key: "scopeDistrict", label: "Scope district" },
      ],
      rows,
    };
  }

  if (
    type === "investigations" &&
    national &&
    (sessionCan(session, "users.view") || sessionCan(session, "properties.suspend"))
  ) {
    const rows = await db
      .select({
        id: investigationCases.id,
        caseNumber: investigationCases.caseNumber,
        subjectType: investigationCases.subjectType,
        category: investigationCases.category,
        priority: investigationCases.priority,
        status: investigationCases.status,
        summary: investigationCases.summary,
        assignedName: staff.name,
        resolution: investigationCases.resolution,
        createdAt: investigationCases.createdAt,
      })
      .from(investigationCases)
      .leftJoin(staff, eq(investigationCases.assignedStaffId, staff.id))
      .orderBy(desc(investigationCases.createdAt))
      .limit(10000);
    payload = {
      name: "investigations",
      columns: [
        { key: "id", label: "ID" },
        { key: "caseNumber", label: "Case" },
        { key: "subjectType", label: "Subject" },
        { key: "category", label: "Category" },
        { key: "priority", label: "Priority" },
        { key: "status", label: "Status" },
        { key: "summary", label: "Summary" },
        { key: "assignedName", label: "Assigned" },
        { key: "resolution", label: "Resolution" },
        { key: "createdAt", label: "Created" },
      ],
      rows,
    };
  }

  if (!payload) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return new NextResponse(toCsv(payload), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="homelinka-${payload.name}-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
