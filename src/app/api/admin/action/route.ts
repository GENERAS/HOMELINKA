import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  announcements,
  blockedPhones,
  cells,
  customRoles,
  districts,
  featureFlags,
  investigationCases,
  landlordOrganizations,
  listings,
  locationCorrections,
  moderationCases,
  notificationTemplates,
  platformSettings,
  pricingProductPrices,
  pricingProducts,
  provinces,
  refundRequests,
  reports,
  seekers,
  sectors,
  staff,
  staffGeographicScopes,
  supportMessages,
  supportTickets,
  systemIncidents,
  systemErrors,
  unlocks,
  userRoles,
  users,
  verificationCases,
  villages,
} from "@/db/schema";
import { notifyMatchingAlerts } from "@/lib/alerts";
import { writeAudit } from "@/lib/audit";
import { reportSystemIssue } from "@/lib/system-health-server";
import { LISTING_TTL_HOURS } from "@/lib/constants";
import { resolveLocation } from "@/lib/locations-server";
import { sendEmail, sendSms } from "@/lib/notify";
import { getSiteUrl } from "@/lib/site";
import {
  canAccessGeography,
  createInviteToken,
  createStaffPassword,
  effectivePermissions,
  getStaffSession,
  hashInviteToken,
  hashPassword,
  isAdminLevel,
  isPermission,
  isStaffRole,
  normalizeIdentifier,
  sessionCan,
  verifyPasswordHash,
  type AdminLevel,
  type Permission,
  type StaffRole,
} from "@/lib/staff-auth";
import {
  decryptMfaSecret,
  encryptMfaSecret,
  generateMfaSecret,
  otpauthUrl,
  verifyTotp,
} from "@/lib/mfa";

function inHours(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

async function deliverStaffInvite(identifier: string, inviteUrl: string) {
  const message = `You have been invited to the HomeLinka admin team. Activate your account within 7 days: ${inviteUrl}`;
  if (identifier.includes("@")) {
    return sendEmail(identifier, "Your HomeLinka staff invitation", message);
  }
  return sendSms(identifier, message);
}

export async function POST(req: Request) {
  try {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const can = (permission: Permission) => sessionCan(session, permission);
  const actor = `${session.name} (${session.role})`;
  const forbidden = () =>
    NextResponse.json({ error: "forbidden" }, { status: 403 });
  const isNational =
    session.isBootstrap ||
    session.adminLevel === "superadmin" ||
    session.adminLevel === "national";
  const listingInScope = async (id: string) => {
    const target = await db.query.listings.findFirst({
      where: eq(listings.id, id),
      columns: { provinceCode: true, districtCode: true },
    });
    return Boolean(target && canAccessGeography(session, target));
  };
  const nationalOnly = () => isNational;
  const staffExists = async (id: string) => {
    if (!id) return false;
    const member = await db.query.staff.findFirst({
      where: eq(staff.id, id),
      columns: { id: true },
    });
    return Boolean(member);
  };

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const type = String(body.type ?? "");
  const listingId = body.listingId ? String(body.listingId) : "";
  const reportId = body.reportId ? String(body.reportId) : "";
  const staffId = body.staffId ? String(body.staffId) : "";
  const now = new Date();

  switch (type) {
    case "approve": {
      if (!can("properties.approve")) return forbidden();
      if (!listingId) break;
      if (!(await listingInScope(listingId))) return forbidden();
      const [approved] = await db
        .update(listings)
        .set({
          status: "available",
          lastVerifiedAt: now,
          propertyVerifiedAt: now,
          moderationNote: null,
          expiresAt: inHours(LISTING_TTL_HOURS),
        })
        .where(eq(listings.id, listingId))
        .returning({
          provinceCode: listings.provinceCode,
          districtCode: listings.districtCode,
          sectorCode: listings.sectorCode,
          cellCode: listings.cellCode,
          villageCode: listings.villageCode,
          villageName: listings.villageName,
          sectorName: listings.sectorName,
        });
      if (approved?.provinceCode != null && approved.districtCode != null) {
        await notifyMatchingAlerts(
          {
            provinceCode: approved.provinceCode,
            districtCode: approved.districtCode,
            sectorCode: approved.sectorCode,
            cellCode: approved.cellCode,
            villageCode: approved.villageCode,
          },
          approved.villageName ?? approved.sectorName ?? "your area",
        );
      }
      await writeAudit({
        actor,
        action: "listing.approve",
        entityType: "listing",
        entityId: listingId,
      });
      return NextResponse.json({ ok: true });
    }

    case "reject": {
      if (!can("properties.approve")) return forbidden();
      if (!listingId) break;
      if (!(await listingInScope(listingId))) return forbidden();
      const note = String(body.note ?? "").trim().slice(0, 400);
      if (note.length < 3) {
        return NextResponse.json(
          { error: "rejection_reason_required" },
          { status: 400 },
        );
      }
      await db
        .update(listings)
        .set({
          status: "under_review",
          moderationNote: note,
          flagged: false,
        })
        .where(eq(listings.id, listingId));
      await writeAudit({
        actor,
        action: "listing.reject",
        entityType: "listing",
        entityId: listingId,
        metadata: { note },
      });
      return NextResponse.json({ ok: true });
    }

    case "renew": {
      if (!can("properties.approve")) return forbidden();
      if (!listingId) break;
      if (!(await listingInScope(listingId))) return forbidden();
      await db
        .update(listings)
        .set({
          status: "available",
          lastVerifiedAt: now,
          moderationNote: null,
          expiresAt: inHours(LISTING_TTL_HOURS),
        })
        .where(eq(listings.id, listingId));
      await writeAudit({
        actor,
        action: "listing.renew",
        entityType: "listing",
        entityId: listingId,
        metadata: { hours: LISTING_TTL_HOURS },
      });
      return NextResponse.json({ ok: true });
    }

    case "rented": {
      if (!can("properties.approve")) return forbidden();
      if (!listingId) break;
      if (!(await listingInScope(listingId))) return forbidden();
      await db
        .update(listings)
        .set({ status: "rented", rentedAt: now })
        .where(eq(listings.id, listingId));
      await writeAudit({
        actor,
        action: "listing.rented",
        entityType: "listing",
        entityId: listingId,
      });
      return NextResponse.json({ ok: true });
    }

    case "feature": {
      if (!can("properties.approve")) return forbidden();
      if (!listingId) break;
      if (!(await listingInScope(listingId))) return forbidden();
      const current = await db.query.listings.findFirst({
        where: eq(listings.id, listingId),
        columns: { isFeatured: true },
      });
      if (!current) break;
      await db
        .update(listings)
        .set({ isFeatured: !current.isFeatured })
        .where(eq(listings.id, listingId));
      await writeAudit({
        actor,
        action: "listing.feature",
        entityType: "listing",
        entityId: listingId,
        metadata: { featured: !current.isFeatured },
      });
      return NextResponse.json({ ok: true });
    }

    case "report_confirm": {
      if (!can("properties.reject") || !can("refunds.approve")) {
        return forbidden();
      }
      if (!reportId) break;
      const report = await db.query.reports.findFirst({
        where: eq(reports.id, reportId),
        columns: { id: true, listingId: true, seekerPhone: true },
      });
      if (!report) break;
      if (!(await listingInScope(report.listingId))) return forbidden();

      await db
        .update(reports)
        .set({ adminStatus: "confirmed_refunded" })
        .where(eq(reports.id, reportId));
      await db
        .update(listings)
        .set({ status: "rented", rentedAt: now })
        .where(eq(listings.id, report.listingId));
      await db
        .insert(seekers)
        .values({ phoneNumber: report.seekerPhone, freeUnlockCredits: 1 })
        .onConflictDoUpdate({
          target: seekers.phoneNumber,
          set: {
            freeUnlockCredits: sql`${seekers.freeUnlockCredits} + 1`,
          },
        });
      await writeAudit({
        actor,
        action: "report.confirm_refund",
        entityType: "report",
        entityId: reportId,
        metadata: {
          listingId: report.listingId,
          seekerPhone: report.seekerPhone,
          creditRwf: 500,
        },
      });
      return NextResponse.json({ ok: true });
    }

    case "report_dismiss": {
      if (!can("properties.reject")) return forbidden();
      if (!reportId) break;
      const dismissReport = await db.query.reports.findFirst({
        where: eq(reports.id, reportId),
        columns: { listingId: true },
      });
      if (!dismissReport) break;
      if (!(await listingInScope(dismissReport.listingId))) return forbidden();
      await db
        .update(reports)
        .set({ adminStatus: "dismissed" })
        .where(eq(reports.id, reportId));
      await writeAudit({
        actor,
        action: "report.dismiss",
        entityType: "report",
        entityId: reportId,
      });
      return NextResponse.json({ ok: true });
    }

    case "ban": {
      if (!can("users.suspend")) return forbidden();
      if (!reportId) break;
      const report = await db.query.reports.findFirst({
        where: eq(reports.id, reportId),
        columns: { id: true, listingId: true },
      });
      if (!report) break;
      const listing = await db.query.listings.findFirst({
        where: eq(listings.id, report.listingId),
        columns: { landlordPhone: true },
      });
      if (!listing) break;
      if (!(await listingInScope(report.listingId))) return forbidden();
      await db
        .insert(blockedPhones)
        .values({ phoneNumber: listing.landlordPhone, reason: "broker_commission" })
        .onConflictDoNothing();
      await db
        .update(reports)
        .set({ adminStatus: "dismissed" })
        .where(eq(reports.id, reportId));
      await writeAudit({
        actor,
        action: "landlord.ban",
        entityType: "phone",
        entityId: listing.landlordPhone,
        metadata: { reportId, listingId: report.listingId },
      });
      return NextResponse.json({ ok: true });
    }

    case "verify_identity":
    case "verify_property":
    case "clear_verification": {
      if (!can("properties.approve")) return forbidden();
      if (!listingId) break;
      if (!(await listingInScope(listingId))) return forbidden();
      if (type === "verify_identity") {
        await db
          .update(listings)
          .set({ identityVerifiedAt: now })
          .where(eq(listings.id, listingId));
      } else if (type === "verify_property") {
        await db
          .update(listings)
          .set({ propertyVerifiedAt: now })
          .where(eq(listings.id, listingId));
      } else {
        await db
          .update(listings)
          .set({ identityVerifiedAt: null, propertyVerifiedAt: null })
          .where(eq(listings.id, listingId));
      }
      await writeAudit({
        actor,
        action: `listing.${type}`,
        entityType: "listing",
        entityId: listingId,
      });
      return NextResponse.json({ ok: true });
    }

    case "create": {
      if (!can("properties.create")) return forbidden();
      const landlordName = String(body.landlordName ?? "").trim();
      const landlordPhone = String(body.landlordPhone ?? "").replace(/\D/g, "");
      const title = String(body.title ?? "").trim();
      const propertyType = String(body.propertyType ?? "");
      const rentRwf = Number(body.rentRwf);
      const location = await resolveLocation({
        provinceCode: body.provinceCode,
        districtCode: body.districtCode,
        sectorCode: body.sectorCode,
        cellCode: body.cellCode,
        villageCode: body.villageCode,
      });
      if (
        !landlordName ||
        !landlordPhone ||
        !title ||
        !propertyType ||
        !location ||
        !Number.isInteger(rentRwf) ||
        rentRwf <= 0
      ) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      if (
        !canAccessGeography(session, {
          provinceCode: location.provinceCode,
          districtCode: location.districtCode,
        })
      ) {
        return forbidden();
      }
      await db.insert(listings).values({
        title,
        neighborhood: location.sectorName,
        provinceCode: location.provinceCode,
        provinceName: location.provinceName,
        districtCode: location.districtCode,
        districtName: location.districtName,
        sectorCode: location.sectorCode,
        sectorName: location.sectorName,
        cellCode: location.cellCode,
        cellName: location.cellName,
        villageCode: location.villageCode,
        villageName: location.villageName,
        propertyType,
        rentRwf,
        depositMonths: Number(body.depositMonths ?? 1),
        waterType: body.waterType ? String(body.waterType) : null,
        electricityType: body.electricityType
          ? String(body.electricityType)
          : null,
        walkToRoadMins: body.walkToRoadMins
          ? Number(body.walkToRoadMins)
          : null,
        commonArea: body.commonArea ? String(body.commonArea) : null,
        houseRules: body.houseRules ? String(body.houseRules) : null,
        latitude: body.latitude ? Number(body.latitude) : null,
        longitude: body.longitude ? Number(body.longitude) : null,
        publicDescription: body.publicDescription
          ? String(body.publicDescription)
          : null,
        hiddenDirections: body.hiddenDirections
          ? String(body.hiddenDirections)
          : null,
        landlordName,
        landlordPhone,
        landlordVerifiedAt: now,
        status: "available",
        lastVerifiedAt: now,
        expiresAt: inHours(LISTING_TTL_HOURS),
      });

      await notifyMatchingAlerts(
        {
          provinceCode: location.provinceCode,
          districtCode: location.districtCode,
          sectorCode: location.sectorCode,
          cellCode: location.cellCode,
          villageCode: location.villageCode,
        },
        location.villageName ?? location.sectorName,
      );

      await writeAudit({
        actor,
        action: "listing.create",
        entityType: "listing",
        entityId: landlordPhone,
        metadata: { title, rentRwf, propertyType },
      });
      return NextResponse.json({ ok: true });
    }

    case "staff_change_password": {
      if (!session.staffId) {
        return NextResponse.json(
          { error: "owner_password_is_set_by_env" },
          { status: 400 },
        );
      }
      const currentPassword = String(body.currentPassword ?? "");
      const newPassword = String(body.newPassword ?? "");
      if (newPassword.length < 10) {
        return NextResponse.json(
          { error: "password_too_short" },
          { status: 400 },
        );
      }
      const member = await db.query.staff.findFirst({
        where: eq(staff.id, session.staffId),
        columns: { passwordHash: true },
      });
      if (
        !member ||
        !verifyPasswordHash(currentPassword, member.passwordHash)
      ) {
        return NextResponse.json(
          { error: "wrong_current_password" },
          { status: 403 },
        );
      }
      await db
        .update(staff)
        .set({ passwordHash: hashPassword(newPassword) })
        .where(eq(staff.id, session.staffId));
      await writeAudit({
        actor,
        action: "staff.password_change",
        entityType: "staff",
        entityId: session.staffId,
      });
      return NextResponse.json({ ok: true });
    }

    case "staff_create": {
      if (!can("staff.invite")) return forbidden();
      const name = String(body.name ?? "").trim().slice(0, 120);
      const identifier = normalizeIdentifier(String(body.identifier ?? ""));
      const role = String(body.role ?? "");
      const adminLevel = String(body.adminLevel ?? "national");
      const provinceCode = body.provinceCode
        ? Number(body.provinceCode)
        : null;
      const districtCode = body.districtCode
        ? Number(body.districtCode)
        : null;
      if (
        !name ||
        !identifier ||
        !isStaffRole(role) ||
        !isAdminLevel(adminLevel)
      ) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }

      const isSuper =
        session.isBootstrap || session.adminLevel === "superadmin";
      if (
        !isSuper &&
        (role === "admin" || role === "superadmin" || adminLevel !== "national")
      ) {
        return NextResponse.json(
          { error: "only_superadmin_can_create_administrators" },
          { status: 403 },
        );
      }
      if (!isSuper && !can("roles.assign")) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }

      const roleLevelMap: Partial<Record<StaffRole, AdminLevel>> = {
        district_admin: "district",
        province_admin: "province",
        national_admin: "national",
        admin: "superadmin",
        superadmin: "superadmin",
      };
      const requiredLevel = roleLevelMap[role];
      if (requiredLevel && adminLevel !== requiredLevel) {
        return NextResponse.json({ error: "role_admin_level_mismatch" }, { status: 400 });
      }

      if (adminLevel === "province" || adminLevel === "district") {
        if (!Number.isInteger(provinceCode) || provinceCode == null) {
          return NextResponse.json(
            { error: "province_required" },
            { status: 400 },
          );
        }
        const province = await db.query.provinces.findFirst({
          where: eq(provinces.code, provinceCode),
          columns: { code: true },
        });
        if (!province) {
          return NextResponse.json({ error: "invalid_province" }, { status: 400 });
        }
        if (adminLevel === "district" || districtCode != null) {
          if (!Number.isInteger(districtCode) || districtCode == null) {
            return NextResponse.json(
              { error: "district_required" },
              { status: 400 },
            );
          }
          const district = await db.query.districts.findFirst({
            where: and(
              eq(districts.code, districtCode),
              eq(districts.provinceCode, provinceCode),
            ),
            columns: { code: true },
          });
          if (!district) {
            return NextResponse.json(
              { error: "invalid_district" },
              { status: 400 },
            );
          }
        }
      } else if (provinceCode != null || districtCode != null) {
        return NextResponse.json(
          { error: "national_staff_cannot_have_scope" },
          { status: 400 },
        );
      }

      let customRoleId: string | null = null;
      if (body.customRoleId) {
        if (!can("roles.assign")) return forbidden();
        const customRole = await db.query.customRoles.findFirst({
          where: and(
            eq(customRoles.id, String(body.customRoleId)),
            eq(customRoles.isActive, true),
          ),
          columns: { id: true },
        });
        if (!customRole) {
          return NextResponse.json(
            { error: "invalid_custom_role" },
            { status: 400 },
          );
        }
        customRoleId = customRole.id;
      }

      const inviteToken = createInviteToken();
      const email = identifier.includes("@") ? identifier : null;
      const phone = email ? null : identifier;
      const [created] = await db
        .insert(staff)
        .values({
          name,
          identifier,
          email,
          phone,
          role,
          customRoleId,
          department: String(body.department ?? "").slice(0, 120) || null,
          adminLevel,
          passwordHash: hashPassword(createStaffPassword()),
          isActive: false,
          invitationStatus: "invited",
          inviteTokenHash: hashInviteToken(inviteToken),
          inviteExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          invitedBy: session.staffId,
        })
        .onConflictDoNothing()
        .returning({ id: staff.id, role: staff.role });
      if (!created) {
        return NextResponse.json(
          { error: "identifier_already_exists" },
          { status: 409 },
        );
      }

      if (
        (adminLevel === "province" || adminLevel === "district") &&
        provinceCode != null
      ) {
        await db.insert(staffGeographicScopes).values({
          staffId: created.id,
          level: adminLevel,
          provinceCode,
          districtCode: adminLevel === "district" ? districtCode : null,
        });
      }

      const inviteUrl = `${getSiteUrl()}/admin/invite/${inviteToken}`;
      await deliverStaffInvite(identifier, inviteUrl);

      await writeAudit({
        actor,
        action: "staff.invite",
        entityType: "staff",
        entityId: created.id,
        metadata: {
          name,
          identifier,
          role,
          adminLevel,
          provinceCode,
          districtCode,
          customRoleId,
        },
      });
      return NextResponse.json({
        ok: true,
        staffId: created.id,
        role: created.role,
        identifier,
        customRoleId,
        inviteUrl,
        inviteToken,
      });
    }

    case "staff_update": {
      if (!can("staff.invite")) return forbidden();
      if (!staffId) break;
      if (staffId === session.staffId) {
        return NextResponse.json(
          { error: "cannot_change_own_access" },
          { status: 400 },
        );
      }
      const target = await db.query.staff.findFirst({
        where: eq(staff.id, staffId),
        columns: { id: true, role: true, adminLevel: true },
      });
      if (!target) break;
      const isSuper =
        session.isBootstrap || session.adminLevel === "superadmin";
      if (
        !isSuper &&
        (target.role === "admin" ||
          target.role === "superadmin" ||
          target.adminLevel !== "national")
      ) {
        return forbidden();
      }
      const role = String(body.role ?? target.role);
      const isActive = Boolean(body.isActive);
      if (!isStaffRole(role)) {
        return NextResponse.json({ error: "invalid_role" }, { status: 400 });
      }
      if (role !== target.role && !can("roles.assign")) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
      if (
        !isSuper &&
        (role === "admin" || role === "superadmin")
      ) {
        return forbidden();
      }
      let customRoleId: string | null | undefined;
      if (body.customRoleId !== undefined) {
        if (!can("roles.assign")) {
          return NextResponse.json({ error: "forbidden" }, { status: 403 });
        }
        const requested = String(body.customRoleId ?? "");
        if (requested) {
          const customRole = await db.query.customRoles.findFirst({
            where: and(
              eq(customRoles.id, requested),
              eq(customRoles.isActive, true),
            ),
            columns: { id: true },
          });
          if (!customRole) {
            return NextResponse.json(
              { error: "invalid_custom_role" },
              { status: 400 },
            );
          }
          customRoleId = customRole.id;
        } else {
          customRoleId = null;
        }
      }
      const roleLevelMap: Partial<Record<StaffRole, "district" | "province" | "national" | "superadmin">> = {
        district_admin: "district",
        province_admin: "province",
        national_admin: "national",
        superadmin: "superadmin",
        admin: "superadmin",
      };
      const nextAdminLevel = roleLevelMap[role] ?? target.adminLevel;
      if (isActive && (role === "district_admin" || role === "province_admin")) {
        const scope = await db.query.staffGeographicScopes.findFirst({
          where: eq(staffGeographicScopes.staffId, staffId),
          columns: { id: true },
        });
        if (!scope) {
          return NextResponse.json({ error: "geographic_scope_required_before_activation" }, { status: 400 });
        }
      }
      const [updated] = await db
        .update(staff)
        .set({
          role,
          adminLevel: nextAdminLevel,
          customRoleId,
          isActive,
          invitationStatus: isActive ? "active" : "suspended",
          sessionVersion: sql`${staff.sessionVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(staff.id, staffId))
        .returning({ id: staff.id, role: staff.role, isActive: staff.isActive });
      if (!updated) break;
      await writeAudit({
        actor,
        action: isActive ? "staff.update" : "staff.suspend",
        entityType: "staff",
        entityId: staffId,
        metadata: { role: updated.role, isActive: updated.isActive, customRoleId },
      });
      return NextResponse.json({ ok: true });
    }

    case "staff_reset": {
      if (!can("staff.invite")) return forbidden();
      if (!staffId) break;
      const target = await db.query.staff.findFirst({
        where: eq(staff.id, staffId),
        columns: { role: true },
      });
      if (!target) break;
      if (
        target.role === "superadmin" &&
        !session.isBootstrap &&
        session.role !== "superadmin"
      ) {
        return forbidden();
      }
      const password = createStaffPassword();
      const [updated] = await db
        .update(staff)
        .set({
          passwordHash: hashPassword(password),
          sessionVersion: sql`${staff.sessionVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(staff.id, staffId))
        .returning({ id: staff.id });
      if (!updated) break;
      await writeAudit({
        actor,
        action: "staff.password_reset",
        entityType: "staff",
        entityId: staffId,
      });
      return NextResponse.json({ ok: true, password });
    }

    case "staff_permissions_set": {
      if (!can("roles.assign")) return forbidden();
      if (!staffId) break;
      if (staffId === session.staffId) {
        return NextResponse.json(
          { error: "cannot_change_own_permissions" },
          { status: 400 },
        );
      }
      const target = await db.query.staff.findFirst({
        where: eq(staff.id, staffId),
        columns: { id: true, role: true },
      });
      if (!target) break;
      const isSuper =
        session.isBootstrap || session.adminLevel === "superadmin";
      if (!isSuper && (target.role === "admin" || target.role === "superadmin")) {
        return forbidden();
      }
      const raw = body.permissions;
      if (!Array.isArray(raw)) {
        return NextResponse.json(
          { error: "permissions_required" },
          { status: 400 },
        );
      }
      const requested = raw
        .filter((item): item is string => typeof item === "string")
        .filter((item): item is Permission => isPermission(item));
      const allowed = isSuper
        ? requested
        : requested.filter((permission) => sessionCan(session, permission));
      const serialized =
        allowed.length === 0 ? "[]" : JSON.stringify(Array.from(new Set(allowed)));
      await db
        .update(staff)
        .set({
          permissions: serialized,
          sessionVersion: sql`${staff.sessionVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(staff.id, staffId));
      await writeAudit({
        actor,
        action: "roles.permissions_set",
        entityType: "staff",
        entityId: staffId,
        metadata: { permissions: serialized },
      });
      return NextResponse.json({
        ok: true,
        permissions: effectivePermissions(target.role, serialized),
      });
    }

    case "staff_scopes_set": {
      if (!can("roles.assign") && !can("staff.assign")) return forbidden();
      if (!staffId) break;
      const target = await db.query.staff.findFirst({
        where: eq(staff.id, staffId),
        columns: { id: true, role: true, adminLevel: true },
      });
      if (!target) break;
      const isSuper =
        session.isBootstrap || session.adminLevel === "superadmin";
      if (
        !isSuper &&
        (target.role === "admin" ||
          target.role === "superadmin" ||
          target.adminLevel !== "national")
      ) {
        return forbidden();
      }
      if (target.role === "admin" || target.role === "superadmin") {
        return NextResponse.json({ error: "superadmin_scope_managed_separately" }, { status: 400 });
      }
      const level = String(body.level ?? "province");
      const provinceCode = body.provinceCode ? Number(body.provinceCode) : null;
      const districtCode = body.districtCode ? Number(body.districtCode) : null;
      if (level !== "province" && level !== "district" && level !== "national") {
        return NextResponse.json({ error: "invalid_level" }, { status: 400 });
      }
      if (level === "national") {
        if (target.role === "district_admin" || target.role === "province_admin") {
          return NextResponse.json({ error: "geographic_role_requires_scope" }, { status: 400 });
        }
        await db.delete(staffGeographicScopes).where(eq(staffGeographicScopes.staffId, staffId));
        await db
          .update(staff)
          .set({ adminLevel: "national", sessionVersion: sql`${staff.sessionVersion} + 1`, updatedAt: new Date() })
          .where(eq(staff.id, staffId));
        await writeAudit({ actor, action: "staff.scope_set", entityType: "staff", entityId: staffId, metadata: { level: "national" } });
        return NextResponse.json({ ok: true });
      }
      if (!Number.isInteger(provinceCode) || provinceCode == null) {
        return NextResponse.json({ error: "province_required" }, { status: 400 });
      }
      const province = await db.query.provinces.findFirst({
        where: eq(provinces.code, provinceCode),
        columns: { code: true },
      });
      if (!province) {
        return NextResponse.json({ error: "invalid_province" }, { status: 400 });
      }
      if (level === "district") {
        if (!Number.isInteger(districtCode) || districtCode == null) {
          return NextResponse.json(
            { error: "district_required" },
            { status: 400 },
          );
        }
        const district = await db.query.districts.findFirst({
          where: and(
            eq(districts.code, districtCode),
            eq(districts.provinceCode, provinceCode),
          ),
          columns: { code: true },
        });
        if (!district) {
          return NextResponse.json(
            { error: "invalid_district" },
            { status: 400 },
          );
        }
      }
      await db
        .delete(staffGeographicScopes)
        .where(eq(staffGeographicScopes.staffId, staffId));
      await db.insert(staffGeographicScopes).values({
        staffId,
        level,
        provinceCode,
        districtCode: level === "district" ? districtCode : null,
      });
      await db
        .update(staff)
        .set({
          adminLevel: level,
          sessionVersion: sql`${staff.sessionVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(staff.id, staffId));
      await writeAudit({
        actor,
        action: "staff.scope_set",
        entityType: "staff",
        entityId: staffId,
        metadata: { level, provinceCode, districtCode },
      });
      return NextResponse.json({ ok: true });
    }

    case "staff_revoke_sessions": {
      if (!can("staff.suspend")) return forbidden();
      if (!staffId) break;
      const target = await db.query.staff.findFirst({
        where: eq(staff.id, staffId),
        columns: { role: true },
      });
      if (!target) break;
      if (
        target.role === "superadmin" &&
        !session.isBootstrap &&
        session.role !== "superadmin"
      ) {
        return forbidden();
      }
      await db
        .update(staff)
        .set({
          sessionVersion: sql`${staff.sessionVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(staff.id, staffId));
      await writeAudit({
        actor,
        action: "staff.sessions_revoked",
        entityType: "staff",
        entityId: staffId,
      });
      return NextResponse.json({ ok: true });
    }

    case "mfa_begin": {
      if (!session.staffId) {
        return NextResponse.json(
          { error: "owner_uses_environment_secret" },
          { status: 400 },
        );
      }
      const secret = generateMfaSecret();
      await db
        .update(staff)
        .set({
          mfaSecret: encryptMfaSecret(secret),
          mfaEnabled: false,
          updatedAt: new Date(),
        })
        .where(eq(staff.id, session.staffId));
      return NextResponse.json({
        ok: true,
        secret,
        otpauthUrl: otpauthUrl(secret, session.email ?? session.name),
      });
    }

    case "mfa_enable": {
      if (!session.staffId) {
        return NextResponse.json(
          { error: "owner_uses_environment_secret" },
          { status: 400 },
        );
      }
      const member = await db.query.staff.findFirst({
        where: eq(staff.id, session.staffId),
        columns: { mfaSecret: true },
      });
      if (!member?.mfaSecret) {
        return NextResponse.json({ error: "mfa_not_started" }, { status: 400 });
      }
      const secret = decryptMfaSecret(member.mfaSecret);
      if (!verifyTotp(secret, String(body.code ?? ""))) {
        return NextResponse.json({ error: "invalid_mfa_code" }, { status: 401 });
      }
      await db
        .update(staff)
        .set({
          mfaEnabled: true,
          mfaRequired: true,
          sessionVersion: sql`${staff.sessionVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(staff.id, session.staffId));
      await writeAudit({
        actor,
        action: "staff.mfa_enabled",
        entityType: "staff",
        entityId: session.staffId,
      });
      return NextResponse.json({ ok: true });
    }

    case "user_update": {
      if (!can("users.suspend") || !nationalOnly()) return forbidden();
      const userId = String(body.userId ?? "");
      const status = String(body.status ?? "");
      if (!userId || !["active", "suspended", "restricted"].includes(status)) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      const [updated] = await db
        .update(users)
        .set({
          status,
          suspendedAt: status === "active" ? null : now,
          adminNotes: body.adminNotes
            ? String(body.adminNotes).slice(0, 1000)
            : undefined,
          updatedAt: now,
        })
        .where(eq(users.id, userId))
        .returning({ id: users.id, status: users.status });
      if (!updated) break;
      await writeAudit({
        actor,
        action: "user.status_update",
        entityType: "user",
        entityId: userId,
        metadata: { status, notes: body.adminNotes ?? null },
      });
      return NextResponse.json({ ok: true });
    }

    case "user_role": {
      if (!can("roles.assign") || !nationalOnly()) return forbidden();
      const userId = String(body.userId ?? "");
      const role = String(body.role ?? "").trim();
      const mode = String(body.mode ?? "add");
      if (!userId || !role) break;
      if (mode === "remove") {
        await db
          .delete(userRoles)
          .where(and(eq(userRoles.userId, userId), eq(userRoles.role, role)));
      } else {
        await db
          .insert(userRoles)
          .values({ userId, role, createdBy: session.staffId })
          .onConflictDoNothing();
      }
      await writeAudit({
        actor,
        action: `user.role_${mode}`,
        entityType: "user",
        entityId: userId,
        metadata: { role },
      });
      return NextResponse.json({ ok: true });
    }

    case "landlord_status": {
      if (!can("users.suspend") || !nationalOnly()) return forbidden();
      const organizationId = String(body.organizationId ?? "");
      const status = String(body.status ?? "");
      if (
        !organizationId ||
        !["active", "suspended", "restricted"].includes(status)
      ) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      await db
        .update(landlordOrganizations)
        .set({ status, updatedAt: now })
        .where(eq(landlordOrganizations.id, organizationId));
      await writeAudit({
        actor,
        action: "landlord.status_update",
        entityType: "landlord_organization",
        entityId: organizationId,
        metadata: { status },
      });
      return NextResponse.json({ ok: true });
    }

    case "listing_suspend":
    case "listing_restore":
    case "listing_correction": {
      if (
        type === "listing_correction"
          ? !can("properties.reject")
          : !can("properties.suspend") && !can("properties.restore")
      ) {
        return forbidden();
      }
      if (!listingId || !(await listingInScope(listingId))) return forbidden();
      const note = String(body.note ?? "").trim().slice(0, 500);
      if (type === "listing_correction" && note.length < 3) {
        return NextResponse.json(
          { error: "reason_required" },
          { status: 400 },
        );
      }
      const status =
        type === "listing_suspend"
          ? "suspended"
          : type === "listing_restore"
            ? "available"
            : "requires_correction";
      await db
        .update(listings)
        .set({
          status,
          moderationNote: note || null,
          expiresAt:
            type === "listing_restore" ? inHours(LISTING_TTL_HOURS) : undefined,
        })
        .where(eq(listings.id, listingId));
      await writeAudit({
        actor,
        action: `listing.${type}`,
        entityType: "listing",
        entityId: listingId,
        metadata: { note },
      });
      return NextResponse.json({ ok: true });
    }

    case "moderation_assign": {
      if (!can("properties.view") || !nationalOnly()) return forbidden();
      const caseId = String(body.caseId ?? "");
      if (!caseId) break;
      const target = await db.query.moderationCases.findFirst({
        where: eq(moderationCases.id, caseId),
        columns: { listingId: true },
      });
      if (!target || !(await listingInScope(target.listingId))) {
        return forbidden();
      }
      const assignee = String(body.staffId ?? "");
      if (assignee && !(await staffExists(assignee))) {
        return NextResponse.json({ error: "invalid_staff" }, { status: 400 });
      }
      await db
        .update(moderationCases)
        .set({
          assignedStaffId: assignee || null,
          status: "under_review",
          updatedAt: now,
        })
        .where(eq(moderationCases.id, caseId));
      await writeAudit({
        actor,
        action: "moderation.assign",
        entityType: "moderation_case",
        entityId: caseId,
        metadata: { assignedStaffId: assignee || null },
      });
      return NextResponse.json({ ok: true });
    }

    case "moderation_decide": {
      if (
        !can("properties.approve") &&
        !can("properties.reject")
      ) {
        return forbidden();
      }
      const caseId = String(body.caseId ?? "");
      const decision = String(body.decision ?? "");
      const note = String(body.note ?? "").trim().slice(0, 500);
      if (!caseId || !["approved", "rejected", "dismissed"].includes(decision)) {
        break;
      }
      const target = await db.query.moderationCases.findFirst({
        where: eq(moderationCases.id, caseId),
        columns: { listingId: true },
      });
      if (!target || !(await listingInScope(target.listingId))) {
        return forbidden();
      }
      await db
        .update(moderationCases)
        .set({
          status: decision,
          notes: note || null,
          decidedByStaffId: session.staffId,
          decidedAt: now,
          updatedAt: now,
        })
        .where(eq(moderationCases.id, caseId));
      if (decision === "approved") {
        await db
          .update(listings)
          .set({
            status: "available",
            lastVerifiedAt: now,
            moderationNote: null,
            expiresAt: inHours(LISTING_TTL_HOURS),
          })
          .where(eq(listings.id, target.listingId));
      } else if (decision === "rejected") {
        await db
          .update(listings)
          .set({ status: "rejected", moderationNote: note || null })
          .where(eq(listings.id, target.listingId));
      }
      await writeAudit({
        actor,
        action: "moderation.decide",
        entityType: "moderation_case",
        entityId: caseId,
        metadata: { decision, note, listingId: target.listingId },
      });
      return NextResponse.json({ ok: true });
    }

    case "verification_assign": {
      if (!can("verification.review") || !nationalOnly()) return forbidden();
      const caseId = String(body.caseId ?? "");
      if (!caseId) break;
      const assignee = String(body.staffId ?? "");
      if (assignee && !(await staffExists(assignee))) {
        return NextResponse.json({ error: "invalid_staff" }, { status: 400 });
      }
      await db
        .update(verificationCases)
        .set({
          assignedStaffId: assignee || null,
          status: "under_review",
          updatedAt: now,
        })
        .where(eq(verificationCases.id, caseId));
      await writeAudit({
        actor,
        action: "verification.assign",
        entityType: "verification_case",
        entityId: caseId,
        metadata: { assignedStaffId: assignee || null },
      });
      return NextResponse.json({ ok: true });
    }

    case "verification_decide": {
      if (
        !can("verification.approve") &&
        !can("verification.reject")
      ) {
        return forbidden();
      }
      const caseId = String(body.caseId ?? "");
      const decision = String(body.decision ?? "");
      const note = String(body.note ?? "").trim().slice(0, 500);
      if (!caseId || !["approved", "rejected", "info_requested"].includes(decision)) {
        break;
      }
      const target = await db.query.verificationCases.findFirst({
        where: eq(verificationCases.id, caseId),
        columns: { listingId: true, subjectType: true },
      });
      if (!target) break;
      if (target.listingId && !(await listingInScope(target.listingId))) {
        return forbidden();
      }
      await db
        .update(verificationCases)
        .set({
          status: decision,
          decisionReason: note || null,
          decidedByStaffId: session.staffId,
          decidedAt: now,
          updatedAt: now,
        })
        .where(eq(verificationCases.id, caseId));
      if (target.listingId && decision === "approved") {
        await db
          .update(listings)
          .set(
            target.subjectType === "identity"
              ? { identityVerifiedAt: now }
              : { propertyVerifiedAt: now },
          )
          .where(eq(listings.id, target.listingId));
      }
      await writeAudit({
        actor,
        action: "verification.decide",
        entityType: "verification_case",
        entityId: caseId,
        metadata: { decision, note, listingId: target.listingId },
      });
      return NextResponse.json({ ok: true });
    }

    case "support_assign": {
      if (!can("support.assign")) return forbidden();
      const ticketId = String(body.ticketId ?? "");
      if (!ticketId) break;
      const assignee = String(body.staffId ?? "");
      if (assignee && !(await staffExists(assignee))) {
        return NextResponse.json({ error: "invalid_staff" }, { status: 400 });
      }
      await db
        .update(supportTickets)
        .set({
          assignedStaffId: assignee || null,
          status: assignee ? "in_progress" : "open",
          updatedAt: now,
        })
        .where(eq(supportTickets.id, ticketId));
      await writeAudit({
        actor,
        action: "support.assign",
        entityType: "support_ticket",
        entityId: ticketId,
        metadata: { assignedStaffId: assignee || null },
      });
      return NextResponse.json({ ok: true });
    }

    case "support_reply": {
      if (!can("support.reply")) return forbidden();
      const ticketId = String(body.ticketId ?? "");
      const message = String(body.message ?? "").trim().slice(0, 4000);
      if (!ticketId || message.length < 1) break;
      await db.insert(supportMessages).values({
        ticketId,
        authorType: "staff",
        authorId: session.staffId ?? "bootstrap-owner",
        body: message,
        isInternal: Boolean(body.internal),
      });
      await db
        .update(supportTickets)
        .set({ status: "in_progress", updatedAt: now })
        .where(eq(supportTickets.id, ticketId));
      await writeAudit({
        actor,
        action: "support.reply",
        entityType: "support_ticket",
        entityId: ticketId,
        metadata: { internal: Boolean(body.internal) },
      });
      return NextResponse.json({ ok: true });
    }

    case "support_status": {
      if (!can("support.resolve") && !can("support.assign")) {
        return forbidden();
      }
      const ticketId = String(body.ticketId ?? "");
      const status = String(body.status ?? "");
      if (!ticketId || !["open", "in_progress", "waiting", "resolved", "closed"].includes(status)) {
        break;
      }
      await db
        .update(supportTickets)
        .set({
          status,
          resolution: body.resolution
            ? String(body.resolution).slice(0, 2000)
            : undefined,
          updatedAt: now,
          closedAt: status === "closed" ? now : null,
        })
        .where(eq(supportTickets.id, ticketId));
      await writeAudit({
        actor,
        action: "support.status",
        entityType: "support_ticket",
        entityId: ticketId,
        metadata: { status },
      });
      return NextResponse.json({ ok: true });
    }

    case "refund_create": {
      if (!can("refunds.review")) return forbidden();
      const requesterPhone = String(body.requesterPhone ?? "");
      const reason = String(body.reason ?? "").trim().slice(0, 1000);
      const amountRwf = Number(body.amountRwf);
      if (
        !requesterPhone ||
        reason.length < 3 ||
        !Number.isInteger(amountRwf) ||
        amountRwf <= 0
      ) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      const [created] = await db
        .insert(refundRequests)
        .values({
          requesterPhone,
          reason,
          amountRwf,
          unlockId: body.unlockId ? String(body.unlockId) : null,
          listingId: body.listingId ? String(body.listingId) : null,
        })
        .returning({ id: refundRequests.id });
      await writeAudit({
        actor,
        action: "refund.create",
        entityType: "refund_request",
        entityId: created?.id ?? null,
        metadata: { requesterPhone, amountRwf, reason },
      });
      return NextResponse.json({ ok: true });
    }

    case "refund_decide": {
      if (!can("refunds.approve")) return forbidden();
      const refundId = String(body.refundId ?? "");
      const decision = String(body.decision ?? "");
      const note = String(body.note ?? "").trim().slice(0, 500);
      if (!refundId || !["approved", "rejected", "refunded"].includes(decision)) {
        break;
      }
      const refund = await db.query.refundRequests.findFirst({
        where: eq(refundRequests.id, refundId),
        columns: {
          id: true,
          unlockId: true,
          listingId: true,
          requesterPhone: true,
          amountRwf: true,
        },
      });
      if (!refund) break;
      if (refund.listingId && !(await listingInScope(refund.listingId))) {
        return forbidden();
      }
      await db
        .update(refundRequests)
        .set({
          status: decision,
          decisionReason: note || null,
          reviewedByStaffId: session.staffId,
          reviewedAt: now,
          refundedAt: decision === "refunded" ? now : null,
          updatedAt: now,
        })
        .where(eq(refundRequests.id, refundId));
      if (decision === "refunded") {
        await db
          .insert(seekers)
          .values({
            phoneNumber: refund.requesterPhone,
            freeUnlockCredits: 1,
          })
          .onConflictDoUpdate({
            target: seekers.phoneNumber,
            set: {
              freeUnlockCredits: sql`${seekers.freeUnlockCredits} + 1`,
            },
          });
      }
      await writeAudit({
        actor,
        action: "refund.decide",
        entityType: "refund_request",
        entityId: refundId,
        metadata: { decision, note, amountRwf: refund.amountRwf },
      });
      return NextResponse.json({ ok: true });
    }

    case "payment_reconcile": {
      if (!can("payments.reconcile")) return forbidden();
      const unlockId = String(body.unlockId ?? "");
      const status = String(body.status ?? "");
      if (!unlockId || !["completed", "failed", "pending"].includes(status)) {
        break;
      }
      const target = await db.query.unlocks.findFirst({
        where: eq(unlocks.id, unlockId),
        columns: { listingId: true },
      });
      if (!target || !(await listingInScope(target.listingId))) {
        return forbidden();
      }
      await db
        .update(unlocks)
        .set({
          status: status as "completed" | "failed" | "pending",
          reconciledAt: now,
          reconciledByStaffId: session.staffId,
          paidAt: status === "completed" ? now : null,
          updatedAt: now,
        })
        .where(eq(unlocks.id, unlockId));
      await writeAudit({
        actor,
        action: "payment.reconcile",
        entityType: "unlock",
        entityId: unlockId,
        metadata: { status },
      });
      return NextResponse.json({ ok: true });
    }

    case "staff_resend_invite": {
      if (!can("staff.invite")) return forbidden();
      if (!staffId) break;
      const token = createInviteToken();
      const [updated] = await db
        .update(staff)
        .set({
          inviteTokenHash: hashInviteToken(token),
          inviteExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          invitationStatus: "invited",
          isActive: false,
          sessionVersion: sql`${staff.sessionVersion} + 1`,
          updatedAt: now,
        })
        .where(eq(staff.id, staffId))
        .returning({ id: staff.id, identifier: staff.identifier });
      if (!updated) break;
      const inviteUrl = `${getSiteUrl()}/admin/invite/${token}`;
      await deliverStaffInvite(updated.identifier, inviteUrl);
      await writeAudit({
        actor,
        action: "staff.invite_resent",
        entityType: "staff",
        entityId: staffId,
      });
      return NextResponse.json({
        ok: true,
        identifier: updated.identifier,
        inviteUrl,
        inviteToken: token,
      });
    }

    case "staff_cancel_invite": {
      if (!can("staff.invite")) return forbidden();
      if (!staffId) break;
      const [updated] = await db
        .update(staff)
        .set({
          invitationStatus: "revoked",
          isActive: false,
          inviteTokenHash: null,
          inviteExpiresAt: null,
          sessionVersion: sql`${staff.sessionVersion} + 1`,
          updatedAt: now,
        })
        .where(eq(staff.id, staffId))
        .returning({ id: staff.id });
      if (!updated) break;
      await writeAudit({
        actor,
        action: "staff.invite_cancelled",
        entityType: "staff",
        entityId: staffId,
      });
      return NextResponse.json({ ok: true });
    }

    case "role_save": {
      if (!can("roles.assign") || !nationalOnly()) return forbidden();
      const roleId = body.roleId ? String(body.roleId) : "";
      const name = String(body.name ?? "").trim().slice(0, 100);
      const description = String(body.description ?? "").trim().slice(0, 500);
      const baseRole = String(body.baseRole ?? "operations");
      if (!name || !isStaffRole(baseRole)) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      const raw = Array.isArray(body.permissions) ? body.permissions : [];
      const permissionList = raw
        .filter((item): item is string => typeof item === "string")
        .filter(isPermission);
      const serialized = JSON.stringify(Array.from(new Set(permissionList)));
      let savedRoleId = roleId;
      if (roleId) {
        await db
          .update(customRoles)
          .set({
            name,
            description: description || null,
            baseRole,
            permissions: serialized,
            updatedAt: now,
          })
          .where(eq(customRoles.id, roleId));
      } else {
        const [createdRole] = await db
          .insert(customRoles)
          .values({
            name,
            description: description || null,
            baseRole,
            permissions: serialized,
            createdByStaffId: session.staffId,
          })
          .onConflictDoNothing()
          .returning({ id: customRoles.id });
        savedRoleId = createdRole?.id ?? "";
      }
      await writeAudit({
        actor,
        action: roleId ? "role.update" : "role.create",
        entityType: "custom_role",
        entityId: savedRoleId || name,
        metadata: { name, baseRole, permissions: serialized },
      });
      return NextResponse.json({ ok: true, roleId: savedRoleId });
    }

    case "role_toggle": {
      if (!can("roles.assign") || !nationalOnly()) return forbidden();
      const roleId = String(body.roleId ?? "");
      const isActive = Boolean(body.isActive);
      if (!roleId) break;
      await db
        .update(customRoles)
        .set({ isActive, updatedAt: now })
        .where(eq(customRoles.id, roleId));
      await writeAudit({
        actor,
        action: "role.toggle",
        entityType: "custom_role",
        entityId: roleId,
        metadata: { isActive },
      });
      return NextResponse.json({ ok: true });
    }

    case "settings_save": {
      if (!can("settings.configure") || !nationalOnly()) return forbidden();
      const entries = Array.isArray(body.settings) ? body.settings : [];
      for (const entry of entries) {
        if (!entry || typeof entry !== "object") continue;
        const record = entry as Record<string, unknown>;
        const key = String(record.key ?? "").trim().slice(0, 100);
        const value = String(record.value ?? "").slice(0, 4000);
        if (!key) continue;
        await db
          .insert(platformSettings)
          .values({
            key,
            value,
            description: record.description
              ? String(record.description).slice(0, 500)
              : null,
            category: record.category
              ? String(record.category).slice(0, 100)
              : "general",
            updatedByStaffId: session.staffId,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: platformSettings.key,
            set: {
              value,
              updatedByStaffId: session.staffId,
              updatedAt: now,
            },
          });
      }
      await writeAudit({
        actor,
        action: "settings.update",
        entityType: "platform_settings",
        entityId: "bulk",
        metadata: { count: entries.length },
      });
      return NextResponse.json({ ok: true });
    }

    case "pricing_product_save": {
      if (!can("settings.configure") || !nationalOnly()) return forbidden();
      const id = String(body.id ?? "");
      const unitAmountMinor = Number(body.unitAmountMinor);
      const active = Boolean(body.active);
      if (!id || !Number.isInteger(unitAmountMinor) || unitAmountMinor < 0) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      const current = await db.query.pricingProducts.findFirst({
        where: eq(pricingProducts.id, id),
        columns: { unitAmountMinor: true, active: true },
      });
      if (!current) break;
      await db
        .update(pricingProducts)
        .set({ unitAmountMinor, active, updatedAt: now })
        .where(eq(pricingProducts.id, id));
      if (current.unitAmountMinor !== unitAmountMinor) {
        await db.insert(pricingProductPrices).values({
          productId: id,
          currency: "RWF",
          unitAmountMinor,
          effectiveFrom: now,
          createdByStaffId: session.staffId ?? null,
          reason: "admin_update",
        });
      }
      await writeAudit({
        actor,
        action: "pricing.update",
        entityType: "pricing_product",
        entityId: id,
        previousValue: {
          unitAmountMinor: current.unitAmountMinor,
          active: current.active,
        },
        newValue: { unitAmountMinor, active },
        metadata: { source: "superadmin_console" },
      });
      return NextResponse.json({ ok: true });
    }

    case "feature_flag_save": {
      if (!can("settings.configure") || !nationalOnly()) return forbidden();
      const key = String(body.key ?? "").trim().slice(0, 100);
      const name = String(body.name ?? key).trim().slice(0, 150);
      const enabled = Boolean(body.enabled);
      const rolloutPct = Math.max(
        0,
        Math.min(100, Number(body.rolloutPct ?? 100)),
      );
      if (!key || !name) break;
      await db
        .insert(featureFlags)
        .values({
          key,
          name,
          description: body.description
            ? String(body.description).slice(0, 500)
            : null,
          enabled,
          rolloutPct,
          updatedByStaffId: session.staffId,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: featureFlags.key,
          set: {
            name,
            description: body.description
              ? String(body.description).slice(0, 500)
              : null,
            enabled,
            rolloutPct,
            updatedByStaffId: session.staffId,
            updatedAt: now,
          },
        });
      await writeAudit({
        actor,
        action: "feature_flag.update",
        entityType: "feature_flag",
        entityId: key,
        metadata: { enabled, rolloutPct },
      });
      return NextResponse.json({ ok: true });
    }

    case "announcement_save": {
      if (!can("settings.configure") || !nationalOnly()) return forbidden();
      const title = String(body.title ?? "").trim().slice(0, 200);
      const text = String(body.body ?? "").trim().slice(0, 5000);
      const audience = String(body.audience ?? "all");
      const channel = String(body.channel ?? "in_app");
      const send = Boolean(body.send);
      if (title.length < 3 || text.length < 3) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      const [created] = await db
        .insert(announcements)
        .values({
          title,
          body: text,
          audience,
          channel,
          status: send ? "sent" : "draft",
          sentAt: send ? now : null,
          createdByStaffId: session.staffId,
        })
        .returning({ id: announcements.id });
      await writeAudit({
        actor,
        action: send ? "announcement.send" : "announcement.create",
        entityType: "announcement",
        entityId: created?.id ?? null,
        metadata: { title, audience, channel },
      });
      return NextResponse.json({ ok: true, id: created?.id });
    }

    case "template_save": {
      if (!can("settings.configure") || !nationalOnly()) return forbidden();
      const key = String(body.key ?? "").trim().slice(0, 100);
      const name = String(body.name ?? key).trim().slice(0, 150);
      const text = String(body.body ?? "").slice(0, 5000);
      if (!key || !name || !text) break;
      await db
        .insert(notificationTemplates)
        .values({
          key,
          name,
          channel: String(body.channel ?? "in_app"),
          subject: body.subject ? String(body.subject).slice(0, 200) : null,
          body: text,
          isActive: body.isActive === undefined ? true : Boolean(body.isActive),
          updatedByStaffId: session.staffId,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: notificationTemplates.key,
          set: {
            name,
            channel: String(body.channel ?? "in_app"),
            subject: body.subject ? String(body.subject).slice(0, 200) : null,
            body: text,
            isActive:
              body.isActive === undefined ? true : Boolean(body.isActive),
            updatedByStaffId: session.staffId,
            updatedAt: now,
          },
        });
      await writeAudit({
        actor,
        action: "notification_template.save",
        entityType: "notification_template",
        entityId: key,
      });
      return NextResponse.json({ ok: true });
    }

    case "incident_save": {
      if (!can("settings.configure") || !nationalOnly()) return forbidden();
      const incidentId = body.incidentId ? String(body.incidentId) : "";
      const title = String(body.title ?? "").trim().slice(0, 200);
      const description = String(body.description ?? "").trim().slice(0, 3000);
      const severity = String(body.severity ?? "minor");
      const status = String(body.status ?? "open");
      if (
        title.length < 3 ||
        description.length < 3 ||
        !["minor", "major", "critical"].includes(severity) ||
        !["open", "investigating", "monitoring", "resolved"].includes(status)
      ) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      if (incidentId) {
        await db
          .update(systemIncidents)
          .set({
            title,
            description,
            severity,
            status,
            affectedArea: body.affectedArea
              ? String(body.affectedArea).slice(0, 200)
              : null,
            assignedStaffId: body.staffId ? String(body.staffId) : null,
            resolvedAt: status === "resolved" ? now : null,
            updatedAt: now,
          })
          .where(eq(systemIncidents.id, incidentId));
      } else {
        await db.insert(systemIncidents).values({
          title,
          description,
          severity,
          status,
          affectedArea: body.affectedArea
            ? String(body.affectedArea).slice(0, 200)
            : null,
          assignedStaffId: body.staffId ? String(body.staffId) : null,
          createdByStaffId: session.staffId,
        });
      }
      await writeAudit({
        actor,
        action: incidentId ? "incident.update" : "incident.create",
        entityType: "system_incident",
        entityId: incidentId || title,
        metadata: { severity, status },
      });
      return NextResponse.json({ ok: true });
    }

    case "investigation_save": {
      if (!can("users.suspend") && !can("properties.suspend")) {
        return forbidden();
      }
      if (!nationalOnly() && !can("properties.suspend")) return forbidden();
      const investigationId = body.investigationId
        ? String(body.investigationId)
        : "";
      const summary = String(body.summary ?? "").trim().slice(0, 3000);
      const category = String(body.category ?? "fraud");
      const priority = String(body.priority ?? "normal");
      const status = String(body.status ?? "open");
      const linkedListingId = body.listingId ? String(body.listingId) : null;
      if (summary.length < 3) {
        return NextResponse.json({ error: "summary_required" }, { status: 400 });
      }
      if (linkedListingId && !(await listingInScope(linkedListingId))) {
        return forbidden();
      }
      if (investigationId) {
        await db
          .update(investigationCases)
          .set({
            category,
            priority,
            status,
            summary,
            assignedStaffId: body.staffId ? String(body.staffId) : null,
            resolution: body.resolution
              ? String(body.resolution).slice(0, 3000)
              : null,
            closedAt: status === "closed" ? now : null,
            updatedAt: now,
          })
          .where(eq(investigationCases.id, investigationId));
      } else {
        const caseNumber = `INV-${Date.now().toString(36).toUpperCase()}`;
        await db.insert(investigationCases).values({
          caseNumber,
          subjectType: String(body.subjectType ?? "listing"),
          subjectId: body.subjectId ? String(body.subjectId) : linkedListingId,
          listingId: linkedListingId,
          userId: body.userId ? String(body.userId) : null,
          category,
          priority,
          status,
          summary,
          assignedStaffId: body.staffId ? String(body.staffId) : null,
          createdByStaffId: session.staffId,
        });
      }
      await writeAudit({
        actor,
        action: investigationId ? "investigation.update" : "investigation.create",
        entityType: "investigation_case",
        entityId: investigationId || linkedListingId || "new",
        metadata: { category, priority, status },
      });
      return NextResponse.json({ ok: true });
    }

    case "location_correction_review": {
      if (!can("locations.manage") || !nationalOnly()) return forbidden();
      const correctionId = String(body.correctionId ?? "");
      const decision = String(body.decision ?? "");
      if (!correctionId || !["approved", "rejected"].includes(decision)) break;
      const correction = await db.query.locationCorrections.findFirst({
        where: eq(locationCorrections.id, correctionId),
        columns: {
          locationLevel: true,
          locationCode: true,
          proposedName: true,
        },
      });
      if (!correction) break;
      if (decision === "approved") {
        const name = correction.proposedName;
        const code = correction.locationCode;
        if (correction.locationLevel === "province") {
          await db
            .update(provinces)
            .set({ name })
            .where(eq(provinces.code, Number(code)));
        } else if (correction.locationLevel === "district") {
          await db
            .update(districts)
            .set({ name })
            .where(eq(districts.code, Number(code)));
        } else if (correction.locationLevel === "sector") {
          await db.update(sectors).set({ name }).where(eq(sectors.code, code));
        } else if (correction.locationLevel === "cell") {
          await db
            .update(cells)
            .set({ name })
            .where(eq(cells.code, Number(code)));
        } else if (correction.locationLevel === "village") {
          await db
            .update(villages)
            .set({ name })
            .where(eq(villages.code, Number(code)));
        }
      }
      await db
        .update(locationCorrections)
        .set({
          status: decision,
          reviewedByStaffId: session.staffId,
          reviewedAt: now,
        })
        .where(eq(locationCorrections.id, correctionId));
      await writeAudit({
        actor,
        action: "location_correction.review",
        entityType: "location_correction",
        entityId: correctionId,
        metadata: { decision, locationLevel: correction.locationLevel },
      });
      return NextResponse.json({ ok: true });
    }

    case "system_error_set_status": {
      if (!can("settings.view")) return forbidden();
      const id = String(body.id ?? "");
      const status = String(body.status ?? "");
      if (!id || !["open", "investigating", "resolved", "ignored"].includes(status)) {
        return NextResponse.json({ error: "invalid_input" }, { status: 400 });
      }
      const existing = await db.query.systemErrors.findFirst({ where: eq(systemErrors.id, id), columns: { id: true, status: true, title: true } });
      if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });
      await db.update(systemErrors).set({ status: status as "open" | "investigating" | "resolved" | "ignored", resolvedAt: status === "resolved" ? now : null, wasRegression: false }).where(eq(systemErrors.id, id));
      await writeAudit({ actor, action: "system_error.status", entityType: "system_error", entityId: id, metadata: { from: existing.status, to: status, title: existing.title } });
      return NextResponse.json({ ok: true });
    }

    default:
      return NextResponse.json({ error: "unknown_action" }, { status: 400 });
  }

  return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  } catch (error) {
    reportSystemIssue(error, {
      actorType: "admin",
      category: "admin_control",
      whatHappened: "An admin control action failed before it could complete.",
      whyItHappened: "The server hit an unexpected error while processing an admin action.",
      whereItHappened: "/api/admin/action",
      routeOrFile: "/api/admin/action",
      action: "run admin action",
    });
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}



