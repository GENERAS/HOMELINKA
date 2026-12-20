import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  landlordOrganizations,
  listings,
  notifications,
  users,
  verificationCases,
} from "@/db/schema";
import { writeStaffAudit } from "@/lib/audit";
import {
  FINAL_VERIFICATION_STATUSES,
  INFO_STATUSES,
  verificationCaseInScope,
  verificationSubjectLabel,
} from "@/lib/verification";
import {
  getStaffSession,
  sessionCan,
  type StaffSession,
} from "@/lib/staff-auth";

type CaseRecord = typeof verificationCases.$inferSelect;
type ListingRecord = typeof listings.$inferSelect;
type UserRecord = typeof users.$inferSelect;

function isFinal(status: string): boolean {
  return (FINAL_VERIFICATION_STATUSES as readonly string[]).includes(status);
}

function subjectTitle(subjectType: string): string {
  return verificationSubjectLabel(subjectType).toLowerCase();
}

async function notifyLandlord(
  target: {
    verificationCase: CaseRecord;
    listing: ListingRecord | null;
    user: UserRecord | null;
  },
  type: string,
  title: string,
  body: string,
) {
  const userId =
    target.verificationCase.userId ?? target.listing?.landlordUserId ?? null;
  const phoneNumber = userId
    ? null
    : (target.user?.phoneNumber ?? target.listing?.landlordPhone ?? null);
  if (!userId && !phoneNumber) return;

  await db.insert(notifications).values({
    userId,
    phoneNumber,
    type,
    title,
    body,
    listingId: target.listing?.id ?? null,
    href: target.listing
      ? `/landlord/properties/${target.listing.id}`
      : "/landlord/verification",
  });
}

async function applyApproval(
  session: StaffSession,
  target: {
    verificationCase: CaseRecord;
    listing: ListingRecord | null;
  },
) {
  const now = new Date();
  const subjectType = target.verificationCase.subjectType;
  const listing = target.listing;
  const userId = target.verificationCase.userId ?? listing?.landlordUserId ?? null;

  if (listing) {
    if (["identity", "landlord", "organization"].includes(subjectType)) {
      await db
        .update(listings)
        .set(
          subjectType === "identity"
            ? { identityVerifiedAt: now }
            : { landlordVerifiedAt: now },
        )
        .where(eq(listings.id, listing.id));
      return;
    }
    if (["property", "property_authorization", "listing"].includes(subjectType)) {
      await db
        .update(listings)
        .set({ propertyVerifiedAt: now })
        .where(eq(listings.id, listing.id));
    }
    return;
  }

  if (!userId) return;

  if (subjectType === "identity") {
    await db
      .update(listings)
      .set({ identityVerifiedAt: now })
      .where(eq(listings.landlordUserId, userId));
    return;
  }
  if (["landlord", "organization"].includes(subjectType)) {
    await db
      .update(listings)
      .set({ landlordVerifiedAt: now })
      .where(eq(listings.landlordUserId, userId));
  }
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
  const caseId = String(body.caseId ?? "");
  const note = String(body.note ?? "").trim().slice(0, 500);
  if (!caseId) {
    return NextResponse.json({ error: "case_required" }, { status: 400 });
  }

  const rows = await db
    .select({
      verificationCase: verificationCases,
      listing: listings,
      user: users,
      organizationName: landlordOrganizations.name,
    })
    .from(verificationCases)
    .leftJoin(listings, eq(verificationCases.listingId, listings.id))
    .leftJoin(users, eq(verificationCases.userId, users.id))
    .leftJoin(
      landlordOrganizations,
      eq(listings.organizationId, landlordOrganizations.id),
    )
    .where(eq(verificationCases.id, caseId))
    .limit(1);

  const target = rows[0];
  if (!target) {
    return NextResponse.json({ error: "case_not_found" }, { status: 404 });
  }

  const inScope = await verificationCaseInScope(session, {
    listingId: target.verificationCase.listingId,
    userId: target.verificationCase.userId,
    listingProvinceCode: target.listing?.provinceCode ?? null,
    listingDistrictCode: target.listing?.districtCode ?? null,
  });
  if (!inScope) return forbidden();

  const current = target.verificationCase;
  const now = new Date();

  switch (type) {
    case "claim": {
      if (!can("verification.review")) return forbidden();
      if (isFinal(current.status)) {
        return NextResponse.json({ error: "case_decided" }, { status: 400 });
      }
      if (
        current.assignedStaffId &&
        current.assignedStaffId !== session.staffId
      ) {
        return NextResponse.json(
          { error: "assigned_to_another_officer" },
          { status: 409 },
        );
      }
      await db
        .update(verificationCases)
        .set({
          assignedStaffId: session.staffId,
          status: "under_review",
          updatedAt: now,
        })
        .where(eq(verificationCases.id, caseId));
      await writeStaffAudit(session, {
        action: "verification.claim",
        entityType: "verification_case",
        entityId: caseId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        metadata: { previousStatus: current.status },
      });
      return NextResponse.json({ ok: true });
    }

    case "release": {
      if (!can("verification.review")) return forbidden();
      if (
        current.assignedStaffId &&
        current.assignedStaffId !== session.staffId
      ) {
        return NextResponse.json(
          { error: "assigned_to_another_officer" },
          { status: 409 },
        );
      }
      const nextStatus = (INFO_STATUSES as readonly string[]).includes(
        current.status,
      )
        ? current.status
        : "submitted";
      await db
        .update(verificationCases)
        .set({
          assignedStaffId: null,
          status: nextStatus,
          updatedAt: now,
        })
        .where(eq(verificationCases.id, caseId));
      await writeStaffAudit(session, {
        action: "verification.release",
        entityType: "verification_case",
        entityId: caseId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        metadata: { previousStatus: current.status },
      });
      return NextResponse.json({ ok: true });
    }

    case "approve":
    case "reject":
    case "info_requested": {
      if (type === "approve" && !can("verification.approve")) {
        return forbidden();
      }
      if (type !== "approve" && !can("verification.reject")) {
        return forbidden();
      }
      if (isFinal(current.status)) {
        return NextResponse.json({ error: "case_decided" }, { status: 400 });
      }
      if (type !== "approve" && note.length < 3) {
        return NextResponse.json({ error: "note_required" }, { status: 400 });
      }

      const status =
        type === "approve"
          ? "approved"
          : type === "reject"
            ? "rejected"
            : "info_requested";
      await db
        .update(verificationCases)
        .set({
          status,
          decisionReason: note || null,
          decidedByStaffId: session.staffId,
          decidedAt: now,
          updatedAt: now,
        })
        .where(eq(verificationCases.id, caseId));

      if (type === "approve") {
        await applyApproval(session, {
          verificationCase: current,
          listing: target.listing ?? null,
        });
        await notifyLandlord(
          {
            verificationCase: current,
            listing: target.listing ?? null,
            user: target.user ?? null,
          },
          "verification_approved",
          "Verification approved",
          `${subjectTitle(current.subjectType)} verification was approved.${note ? ` Note: ${note}` : ""}`,
        );
      } else if (type === "reject") {
        await notifyLandlord(
          {
            verificationCase: current,
            listing: target.listing ?? null,
            user: target.user ?? null,
          },
          "verification_rejected",
          "Verification rejected",
          `${subjectTitle(current.subjectType)} verification was not approved. ${note}`,
        );
      } else {
        await notifyLandlord(
          {
            verificationCase: current,
            listing: target.listing ?? null,
            user: target.user ?? null,
          },
          "verification_info_requested",
          "More verification information needed",
          `More information is needed for ${subjectTitle(current.subjectType)} verification. ${note}`,
        );
      }

      const auditAction =
        type === "approve"
          ? "verification.approved"
          : type === "reject"
            ? "verification.rejected"
            : "verification.info_requested";
      await writeStaffAudit(session, {
        action: auditAction,
        entityType: "verification_case",
        entityId: caseId,
        scopeProvince: target.listing?.provinceCode ?? null,
        scopeDistrict: target.listing?.districtCode ?? null,
        reason: note || null,
        metadata: {
          decision: status,
          previousStatus: current.status,
          listingId: current.listingId,
          subjectType: current.subjectType,
        },
      });
      return NextResponse.json({ ok: true });
    }

    default:
      break;
  }

  return NextResponse.json({ error: "invalid_action" }, { status: 400 });
}
