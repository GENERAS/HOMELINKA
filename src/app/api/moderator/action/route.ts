import { count, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  approvalRequests,
  listingMedia,
  listings,
  moderationCases,
  notifications,
  reports,
} from "@/db/schema";
import { notifyMatchingAlerts } from "@/lib/alerts";
import { writeStaffAudit } from "@/lib/audit";
import { LISTING_TTL_HOURS } from "@/lib/constants";
import {
  MANDATORY_CHECKLIST_IDS,
  MODERATION_REASONS,
} from "@/lib/moderator-constants";
import {
  canAccessGeography,
  getStaffSession,
  sessionCan,
  type StaffSession,
} from "@/lib/staff-auth";

const REASON_VALUES = new Set<string>(
  MODERATION_REASONS.map((item) => item.value),
);

function inHours(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function reasonLabel(value: string | undefined): string {
  if (!value) return "";
  return (
    MODERATION_REASONS.find((item) => item.value === value)?.label ??
    "Other"
  );
}

async function approvalReadiness(
  listing: typeof listings.$inferSelect,
): Promise<string[]> {
  const [media] = await db
    .select({ n: count() })
    .from(listingMedia)
    .where(eq(listingMedia.listingId, listing.id));
  const missing: string[] = [];
  if (listing.title.trim().length < 5) missing.push("title");
  if ((listing.publicDescription ?? "").trim().length < 20) {
    missing.push("description");
  }
  if (!listing.neighborhood.trim()) missing.push("neighborhood");
  if (!listing.provinceCode || !listing.districtCode || !listing.sectorCode) {
    missing.push("location");
  }
  if (!listing.propertyType.trim()) missing.push("property_type");
  if (Number(listing.rentRwf) <= 0) missing.push("rent");
  if (listing.landlordName.trim().length < 2) missing.push("landlord_name");
  if (listing.landlordPhone.replace(/\D/g, "").length < 8) {
    missing.push("landlord_phone");
  }
  if (Number(media?.n ?? 0) === 0) missing.push("photos");
  return missing;
}

async function notifyLandlord(
  listing: {
    id: string;
    title: string;
    landlordUserId: string | null;
    landlordPhone: string;
  },
  type: string,
  title: string,
  body: string,
) {
  await db.insert(notifications).values({
    userId: listing.landlordUserId,
    phoneNumber: listing.landlordUserId ? null : listing.landlordPhone,
    type,
    title,
    body,
    listingId: listing.id,
    href: listing.landlordUserId
      ? `/landlord/properties/${listing.id}`
      : "/account",
  });
}

async function saveCaseDecision(
  session: StaffSession,
  input: {
    listingId: string;
    previousStatus: string;
    status: string;
    newStatus: string;
    notes: string | null;
    assignedStaffId?: string | null;
    decided?: boolean;
  },
) {
  const existing = await db.query.moderationCases.findFirst({
    where: eq(moderationCases.listingId, input.listingId),
    orderBy: [desc(moderationCases.createdAt)],
    columns: { id: true },
  });
  const now = new Date();
  if (existing) {
    await db
      .update(moderationCases)
      .set({
        status: input.status,
        notes: input.notes,
        previousStatus: input.previousStatus,
        newStatus: input.newStatus,
        updatedAt: now,
        ...(input.assignedStaffId !== undefined
          ? { assignedStaffId: input.assignedStaffId }
          : {}),
        ...(input.decided
          ? {
              decidedByStaffId: session.staffId,
              decidedAt: now,
            }
          : {}),
      })
      .where(eq(moderationCases.id, existing.id));
    return;
  }
  await db.insert(moderationCases).values({
    listingId: input.listingId,
    status: input.status,
    notes: input.notes,
    reason: "moderator_action",
    previousStatus: input.previousStatus,
    newStatus: input.newStatus,
    assignedStaffId: input.assignedStaffId ?? null,
    decidedByStaffId: input.decided ? session.staffId : null,
    decidedAt: input.decided ? now : null,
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
  const listingId = String(body.listingId ?? "");
  const relatedListingId = String(body.relatedListingId ?? "");
  const reportId = String(body.reportId ?? "");
  const note = String(body.note ?? "").trim().slice(0, 500);
  const reasonRaw = String(body.reason ?? "");
  const reason = REASON_VALUES.has(reasonRaw) ? reasonRaw : "other";
  const checklist = Array.isArray(body.checklist)
    ? [
        ...new Set(
          body.checklist.filter(
            (item): item is string => typeof item === "string",
          ),
        ),
      ].slice(0, 40)
    : [];
  const now = new Date();

  const listing = listingId
    ? await db.query.listings.findFirst({
        where: eq(listings.id, listingId),
      })
    : null;

  if (listingId && !listing) {
    return NextResponse.json({ error: "listing_not_found" }, { status: 404 });
  }
  if (
    listing &&
    !canAccessGeography(session, {
      provinceCode: listing.provinceCode,
      districtCode: listing.districtCode,
    })
  ) {
    return forbidden();
  }
  const ownSubmission = Boolean(
    listing?.landlordUserId &&
      session.staffId &&
      listing.landlordUserId === session.staffId,
  );

  switch (type) {
    case "claim": {
      if (!can("properties.view") || !listing) break;
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "under_review",
        newStatus: "under_review",
        notes: null,
        assignedStaffId: session.staffId,
      });
      if (listing.status === "pending") {
        await db
          .update(listings)
          .set({ status: "under_review" })
          .where(eq(listings.id, listing.id));
      }
      await writeStaffAudit(session, {
        action: "moderation.claim",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        metadata: { previousStatus: listing.status },
      });
      return NextResponse.json({ ok: true });
    }

    case "release": {
      if (!can("properties.view") || !listing) break;
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "pending",
        newStatus: "pending",
        notes: null,
        assignedStaffId: null,
      });
      if (listing.status === "under_review") {
        await db
          .update(listings)
          .set({ status: "pending" })
          .where(eq(listings.id, listing.id));
      }
      await writeStaffAudit(session, {
        action: "moderation.release",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
      });
      return NextResponse.json({ ok: true });
    }

    case "approve": {
      if (!can("properties.approve") || !listing) return forbidden();
      if (ownSubmission) {
        return NextResponse.json({ error: "self_approval" }, { status: 403 });
      }
      if (["available", "approved"].includes(listing.status)) {
        return NextResponse.json(
          { error: "listing_already_published" },
          { status: 409 },
        );
      }
      const missingChecklist = MANDATORY_CHECKLIST_IDS.filter(
        (id) => !checklist.includes(id),
      );
      if (missingChecklist.length > 0) {
        return NextResponse.json(
          { error: "checklist_incomplete", missing: missingChecklist },
          { status: 400 },
        );
      }
      const missingFields = await approvalReadiness(listing);
      if (missingFields.length > 0) {
        return NextResponse.json(
          { error: "listing_not_ready", missing: missingFields },
          { status: 400 },
        );
      }
      const [updated] = await db
        .update(listings)
        .set({
          status: "available",
          lastVerifiedAt: now,
          moderationNote: null,
          expiresAt: inHours(LISTING_TTL_HOURS),
        })
        .where(eq(listings.id, listing.id))
        .returning({
          provinceCode: listings.provinceCode,
          districtCode: listings.districtCode,
          sectorCode: listings.sectorCode,
          cellCode: listings.cellCode,
          villageCode: listings.villageCode,
          villageName: listings.villageName,
          sectorName: listings.sectorName,
        });
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "approved",
        newStatus: "available",
        notes: note || null,
        decided: true,
      });
      if (updated?.provinceCode != null && updated.districtCode != null) {
        await notifyMatchingAlerts(
          {
            provinceCode: updated.provinceCode,
            districtCode: updated.districtCode,
            sectorCode: updated.sectorCode,
            cellCode: updated.cellCode,
            villageCode: updated.villageCode,
          },
          updated.villageName ?? updated.sectorName ?? "your area",
        );
      }
      await notifyLandlord(
        listing,
        "listing_approved",
        "Listing approved",
        `${listing.title} is now live on HomeLinka and will stay visible while it is available.${note ? ` Note: ${note}` : ""}`,
      );
      await writeStaffAudit(session, {
        action: "listing.approve",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: note || null,
        metadata: {
          previousStatus: listing.status,
          newStatus: "available",
          checklist,
        },
      });
      return NextResponse.json({ ok: true });
    }

    case "note": {
      if (!can("properties.view") || !listing) return forbidden();
      if (note.length < 3) {
        return NextResponse.json({ error: "note_required" }, { status: 400 });
      }
      await writeStaffAudit(session, {
        action: "moderation.note",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        metadata: { note },
      });
      return NextResponse.json({ ok: true });
    }

    case "request_review": {
      if (!can("properties.view") || !listing) return forbidden();
      if (
        !["available", "approved", "rejected", "requires_correction"].includes(
          listing.status,
        )
      ) {
        return NextResponse.json(
          { error: "invalid_status_transition" },
          { status: 409 },
        );
      }
      const wasPublic = ["available", "approved"].includes(listing.status);
      await db
        .update(listings)
        .set({ status: "pending" })
        .where(eq(listings.id, listing.id));
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "pending",
        newStatus: "pending",
        notes: note || "Reopened for review",
        assignedStaffId: null,
      });
      if (wasPublic) {
        await notifyLandlord(
          listing,
          "listing_re_review",
          "Listing is being re-reviewed",
          `${listing.title} is temporarily hidden while the moderation team reviews it again.${note ? ` Note: ${note}` : ""}`,
        );
      }
      await writeStaffAudit(session, {
        action: "listing.reopen",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: note || null,
        metadata: { previousStatus: listing.status, newStatus: "pending" },
      });
      return NextResponse.json({ ok: true });
    }

    case "escalate": {
      if (!can("properties.view") || !listing) return forbidden();
      if (note.length < 3) {
        return NextResponse.json({ error: "note_required" }, { status: 400 });
      }
      await db
        .update(listings)
        .set({ flagged: true, flagReason: "moderation_escalation" })
        .where(eq(listings.id, listing.id));
      await db.insert(approvalRequests).values({
        requestType: "moderation_escalation",
        requestedByStaffId: session.staffId,
        status: "pending",
        targetType: "listing",
        targetId: listing.id,
        payload: JSON.stringify({
          reason,
          note,
          previousStatus: listing.status,
        }),
        reason: `${reasonLabel(reason)}: ${note}`,
      });
      await writeStaffAudit(session, {
        action: "moderation.escalate",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: `${reasonLabel(reason)}: ${note}`,
        metadata: { reason, note },
      });
      return NextResponse.json({ ok: true });
    }

    case "clear_flag": {
      if (!can("properties.view") || !listing) return forbidden();
      if (!listing.flagged) {
        return NextResponse.json(
          { error: "listing_not_flagged" },
          { status: 400 },
        );
      }
      await db
        .update(listings)
        .set({ flagged: false, flagReason: null })
        .where(eq(listings.id, listing.id));
      await writeStaffAudit(session, {
        action: "moderation.clear_flag",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: note || null,
        metadata: { previousFlagReason: listing.flagReason },
      });
      return NextResponse.json({ ok: true });
    }

    case "duplicate_confirm":
    case "duplicate_separate": {
      if (!can("properties.view") || !listing) return forbidden();
      if (!relatedListingId) {
        return NextResponse.json(
          { error: "related_listing_required" },
          { status: 400 },
        );
      }
      if (listing.id === relatedListingId) {
        return NextResponse.json(
          { error: "listing_mismatch" },
          { status: 400 },
        );
      }
      const related = await db.query.listings.findFirst({
        where: eq(listings.id, relatedListingId),
      });
      if (!related) {
        return NextResponse.json(
          { error: "related_listing_not_found" },
          { status: 404 },
        );
      }
      if (
        !canAccessGeography(session, {
          provinceCode: related.provinceCode,
          districtCode: related.districtCode,
        })
      ) {
        return forbidden();
      }
      if (note.length < 3) {
        return NextResponse.json({ error: "note_required" }, { status: 400 });
      }
      if (type === "duplicate_separate") {
        await writeStaffAudit(session, {
          action: "moderation.duplicate_separate",
          entityType: "listing",
          entityId: listing.id,
          scopeProvince: listing.provinceCode,
          scopeDistrict: listing.districtCode,
          reason: note,
          metadata: { relatedListingId: related.id, relatedTitle: related.title },
        });
        return NextResponse.json({ ok: true });
      }
      if (!can("properties.reject")) return forbidden();
      if (listing.status === "rejected") {
        return NextResponse.json(
          { error: "listing_already_rejected" },
          { status: 409 },
        );
      }
      const moderationNote = `Possible duplicate of ${related.title} (${related.id
        .replaceAll("-", "")
        .slice(0, 6)
        .toUpperCase()}). ${note}`;
      await db
        .update(listings)
        .set({ status: "rejected", moderationNote })
        .where(eq(listings.id, listing.id));
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "rejected",
        newStatus: "rejected",
        notes: moderationNote,
        decided: true,
      });
      await notifyLandlord(
        listing,
        "listing_duplicate",
        "Listing marked as duplicate",
        `${listing.title} was marked as a duplicate after review. ${note}`,
      );
      await writeStaffAudit(session, {
        action: "listing.duplicate",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: moderationNote,
        metadata: { relatedListingId: related.id, note },
      });
      return NextResponse.json({ ok: true });
    }

    case "correction": {
      if (!can("properties.reject") || !listing) return forbidden();
      if (note.length < 3) {
        return NextResponse.json(
          { error: "note_required" },
          { status: 400 },
        );
      }
      const moderationNote = `${reasonLabel(reason)}: ${note}`;
      await db
        .update(listings)
        .set({ status: "requires_correction", moderationNote })
        .where(eq(listings.id, listing.id));
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "requires_correction",
        newStatus: "requires_correction",
        notes: moderationNote,
        decided: true,
      });
      await notifyLandlord(
        listing,
        "listing_correction",
        "Listing needs changes",
        `${listing.title} needs changes before it can be published. ${moderationNote}`,
      );
      await writeStaffAudit(session, {
        action: "listing.requires_correction",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: moderationNote,
        metadata: { reason, note, previousStatus: listing.status },
      });
      return NextResponse.json({ ok: true });
    }

    case "reject": {
      if (!can("properties.reject") || !listing) return forbidden();
      if (note.length < 3) {
        return NextResponse.json(
          { error: "note_required" },
          { status: 400 },
        );
      }
      const moderationNote = `${reasonLabel(reason)}: ${note}`;
      await db
        .update(listings)
        .set({ status: "rejected", moderationNote })
        .where(eq(listings.id, listing.id));
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "rejected",
        newStatus: "rejected",
        notes: moderationNote,
        decided: true,
      });
      await notifyLandlord(
        listing,
        "listing_rejected",
        "Listing rejected",
        `${listing.title} was not approved. ${moderationNote}`,
      );
      await writeStaffAudit(session, {
        action: "listing.reject",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: moderationNote,
        metadata: { reason, note, previousStatus: listing.status },
      });
      return NextResponse.json({ ok: true });
    }

    case "suspend": {
      if (!can("properties.suspend") || !listing) return forbidden();
      if (note.length < 3) {
        return NextResponse.json(
          { error: "note_required" },
          { status: 400 },
        );
      }
      await db
        .update(listings)
        .set({ status: "suspended", moderationNote: note })
        .where(eq(listings.id, listing.id));
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "suspended",
        newStatus: "suspended",
        notes: note,
        decided: true,
      });
      await notifyLandlord(
        listing,
        "listing_suspended",
        "Listing suspended",
        `${listing.title} has been suspended after review. ${note}`,
      );
      await writeStaffAudit(session, {
        action: "listing.suspend",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: note,
        metadata: { previousStatus: listing.status },
      });
      return NextResponse.json({ ok: true });
    }

    case "restore": {
      if (!can("properties.restore") || !listing) return forbidden();
      const [updated] = await db
        .update(listings)
        .set({
          status: "available",
          lastVerifiedAt: now,
          moderationNote: null,
          expiresAt: inHours(LISTING_TTL_HOURS),
        })
        .where(eq(listings.id, listing.id))
        .returning({
          provinceCode: listings.provinceCode,
          districtCode: listings.districtCode,
          sectorCode: listings.sectorCode,
          cellCode: listings.cellCode,
          villageCode: listings.villageCode,
          villageName: listings.villageName,
          sectorName: listings.sectorName,
        });
      await saveCaseDecision(session, {
        listingId: listing.id,
        previousStatus: listing.status,
        status: "approved",
        newStatus: "available",
        notes: note || null,
        decided: true,
      });
      if (updated?.provinceCode != null && updated.districtCode != null) {
        await notifyMatchingAlerts(
          {
            provinceCode: updated.provinceCode,
            districtCode: updated.districtCode,
            sectorCode: updated.sectorCode,
            cellCode: updated.cellCode,
            villageCode: updated.villageCode,
          },
          updated.villageName ?? updated.sectorName ?? "your area",
        );
      }
      await notifyLandlord(
        listing,
        "listing_restored",
        "Listing restored",
        `${listing.title} is live again.${note ? ` Note: ${note}` : ""}`,
      );
      await writeStaffAudit(session, {
        action: "listing.restore",
        entityType: "listing",
        entityId: listing.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: note || null,
        metadata: { previousStatus: listing.status, newStatus: "available" },
      });
      return NextResponse.json({ ok: true });
    }

    case "report_dismiss": {
      if (!can("properties.reject") || !reportId) break;
      const report = await db.query.reports.findFirst({
        where: eq(reports.id, reportId),
        columns: { id: true, listingId: true, adminStatus: true },
      });
      if (!report) {
        return NextResponse.json({ error: "report_not_found" }, { status: 404 });
      }
      if (!listing || listing.id !== report.listingId) {
        return NextResponse.json({ error: "listing_mismatch" }, { status: 400 });
      }
      if (report.adminStatus !== "open") {
        return NextResponse.json({ error: "report_not_open" }, { status: 400 });
      }
      await db
        .update(reports)
        .set({
          adminStatus: "dismissed",
          resolutionNote: note || "Dismissed after review.",
          resolvedAt: now,
          updatedAt: now,
        })
        .where(eq(reports.id, report.id));
      await writeStaffAudit(session, {
        action: "report.dismiss",
        entityType: "report",
        entityId: report.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: note || null,
        metadata: { listingId: listing.id },
      });
      return NextResponse.json({ ok: true });
    }

    case "report_correction": {
      if (!can("properties.reject") || !reportId) return forbidden();
      if (!listing) {
        return NextResponse.json({ error: "listing_not_found" }, { status: 404 });
      }
      if (note.length < 3) {
        return NextResponse.json({ error: "note_required" }, { status: 400 });
      }
      const report = await db.query.reports.findFirst({
        where: eq(reports.id, reportId),
        columns: { id: true, listingId: true, adminStatus: true },
      });
      if (!report) {
        return NextResponse.json({ error: "report_not_found" }, { status: 404 });
      }
      if (report.listingId !== listing.id) {
        return NextResponse.json({ error: "listing_mismatch" }, { status: 400 });
      }
      if (report.adminStatus !== "open") {
        return NextResponse.json({ error: "report_not_open" }, { status: 400 });
      }
      await db
        .update(listings)
        .set({ status: "requires_correction", moderationNote: note })
        .where(eq(listings.id, listing.id));
      await db
        .update(reports)
        .set({
          adminStatus: "dismissed",
          resolutionNote: `Listing sent for correction: ${note}`,
          resolvedAt: now,
          updatedAt: now,
        })
        .where(eq(reports.id, report.id));
      await notifyLandlord(
        listing,
        "listing_correction",
        "Listing needs changes",
        `${listing.title} needs changes after a renter report. ${note}`,
      );
      await writeStaffAudit(session, {
        action: "report.correction",
        entityType: "report",
        entityId: report.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: note,
        metadata: { listingId: listing.id },
      });
      return NextResponse.json({ ok: true });
    }

    case "report_suspend": {
      if (!can("properties.suspend") || !reportId) return forbidden();
      if (!listing) {
        return NextResponse.json({ error: "listing_not_found" }, { status: 404 });
      }
      if (note.length < 3) {
        return NextResponse.json({ error: "note_required" }, { status: 400 });
      }
      const report = await db.query.reports.findFirst({
        where: eq(reports.id, reportId),
        columns: { id: true, listingId: true, adminStatus: true },
      });
      if (!report) {
        return NextResponse.json({ error: "report_not_found" }, { status: 404 });
      }
      if (report.listingId !== listing.id) {
        return NextResponse.json({ error: "listing_mismatch" }, { status: 400 });
      }
      if (report.adminStatus !== "open") {
        return NextResponse.json({ error: "report_not_open" }, { status: 400 });
      }
      await db
        .update(listings)
        .set({ status: "suspended", moderationNote: note })
        .where(eq(listings.id, listing.id));
      await db
        .update(reports)
        .set({
          adminStatus: "dismissed",
          resolutionNote: `Reported listing suspended: ${note}`,
          resolvedAt: now,
          updatedAt: now,
        })
        .where(eq(reports.id, report.id));
      await notifyLandlord(
        listing,
        "listing_suspended",
        "Listing suspended",
        `${listing.title} has been suspended after a renter report. ${note}`,
      );
      await writeStaffAudit(session, {
        action: "report.suspend",
        entityType: "report",
        entityId: report.id,
        scopeProvince: listing.provinceCode,
        scopeDistrict: listing.districtCode,
        reason: note,
        metadata: { listingId: listing.id },
      });
      return NextResponse.json({ ok: true });
    }

    default:
      break;
  }

  return NextResponse.json({ error: "invalid_action" }, { status: 400 });
}
