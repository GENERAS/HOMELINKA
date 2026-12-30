import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { customRoles, staff, staffGeographicScopes } from "@/db/schema";

export const ADMIN_COOKIE = "inzu_admin";
export const ADMIN_MAX_AGE = 60 * 60 * 12;

export type StaffRole =
  | "moderator"
  | "verification"
  | "support"
  | "finance"
  | "operations"
  | "marketing"
  | "content"
  | "security"
  | "district_admin"
  | "province_admin"
  | "national_admin"
  | "admin"
  | "superadmin";

export type AdminLevel = "superadmin" | "national" | "province" | "district";

export type Permission =
  | "properties.view"
  | "properties.create"
  | "properties.edit"
  | "properties.approve"
  | "properties.reject"
  | "properties.suspend"
  | "properties.restore"
  | "users.view"
  | "users.edit"
  | "users.suspend"
  | "users.restore"
  | "verification.view"
  | "verification.review"
  | "verification.approve"
  | "verification.reject"
  | "payments.view"
  | "payments.reconcile"
  | "refunds.view"
  | "refunds.review"
  | "refunds.approve"
  | "support.view"
  | "support.reply"
  | "support.assign"
  | "support.resolve"
  | "staff.view"
  | "staff.invite"
  | "staff.suspend"
  | "staff.assign"
  | "roles.view"
  | "roles.assign"
  | "roles.revoke"
  | "analytics.view"
  | "analytics.export"
  | "settings.view"
  | "settings.configure"
  | "audit.view"
  | "audit.export"
  | "locations.manage";

export type StaffScope = {
  level: "province" | "district";
  provinceCode: number;
  districtCode: number | null;
};

export type StaffSession = {
  staffId: string | null;
  name: string;
  role: StaffRole;
  email: string | null;
  department: string | null;
  adminLevel: AdminLevel;
  permissions: Permission[];
  scopes: StaffScope[];
  mfaRequired: boolean;
  mfaEnabled: boolean;
  isBootstrap: boolean;
};

export const PERMISSION_CATALOG: {
  value: Permission;
  label: string;
  group: string;
}[] = [
  { value: "properties.view", label: "View properties", group: "Properties" },
  { value: "properties.create", label: "Create properties", group: "Properties" },
  { value: "properties.edit", label: "Edit properties", group: "Properties" },
  { value: "properties.approve", label: "Approve properties", group: "Properties" },
  { value: "properties.reject", label: "Reject properties", group: "Properties" },
  { value: "properties.suspend", label: "Suspend properties", group: "Properties" },
  { value: "properties.restore", label: "Restore properties", group: "Properties" },
  { value: "users.view", label: "View users", group: "Users" },
  { value: "users.edit", label: "Edit users", group: "Users" },
  { value: "users.suspend", label: "Suspend users", group: "Users" },
  { value: "users.restore", label: "Restore users", group: "Users" },
  { value: "verification.view", label: "View verification cases", group: "Verification" },
  { value: "verification.review", label: "Review verification evidence", group: "Verification" },
  { value: "verification.approve", label: "Approve verification", group: "Verification" },
  { value: "verification.reject", label: "Reject verification", group: "Verification" },
  { value: "payments.view", label: "View payments", group: "Finance" },
  { value: "payments.reconcile", label: "Reconcile payments", group: "Finance" },
  { value: "refunds.view", label: "View refunds", group: "Finance" },
  { value: "refunds.review", label: "Review refunds", group: "Finance" },
  { value: "refunds.approve", label: "Approve refunds", group: "Finance" },
  { value: "support.view", label: "View support tickets", group: "Support" },
  { value: "support.reply", label: "Reply to tickets", group: "Support" },
  { value: "support.assign", label: "Assign tickets", group: "Support" },
  { value: "support.resolve", label: "Resolve tickets", group: "Support" },
  { value: "staff.view", label: "View staff", group: "Staff & access" },
  { value: "staff.invite", label: "Invite staff", group: "Staff & access" },
  { value: "staff.suspend", label: "Suspend staff", group: "Staff & access" },
  { value: "staff.assign", label: "Assign staff work", group: "Staff & access" },
  { value: "roles.view", label: "View roles", group: "Roles" },
  { value: "roles.assign", label: "Assign roles", group: "Roles" },
  { value: "roles.revoke", label: "Revoke roles", group: "Roles" },
  { value: "analytics.view", label: "View analytics", group: "Analytics" },
  { value: "analytics.export", label: "Export analytics", group: "Analytics" },
  { value: "settings.view", label: "View settings", group: "Settings" },
  { value: "settings.configure", label: "Configure settings", group: "Settings" },
  { value: "audit.view", label: "View audit logs", group: "Audit" },
  { value: "audit.export", label: "Export audit logs", group: "Audit" },
  { value: "locations.manage", label: "Manage locations", group: "Locations" },
];

export const ALL_PERMISSIONS: Permission[] = PERMISSION_CATALOG.map(
  (item) => item.value,
);

const PERMISSION_SET = new Set<string>(ALL_PERMISSIONS);

export const ROLE_PERMISSIONS: Record<StaffRole, Permission[]> = {
  moderator: [
    "properties.view",
    "properties.approve",
    "properties.reject",
    "properties.suspend",
    "properties.restore",
    "analytics.view",
  ],
  verification: [
    "properties.view",
    "verification.view",
    "verification.review",
    "verification.approve",
    "verification.reject",
    "analytics.view",
  ],
  support: [
    "properties.view",
    "users.view",
    "support.view",
    "support.reply",
    "support.assign",
    "support.resolve",
    "payments.view",
    "refunds.view",
  ],
  finance: [
    "users.view",
    "payments.view",
    "payments.reconcile",
    "refunds.view",
    "refunds.review",
    "refunds.approve",
    "analytics.view",
    "audit.view",
  ],
  operations: [
    "properties.view",
    "verification.view",
    "support.view",
    "support.assign",
    "staff.view",
    "staff.assign",
    "analytics.view",
    "audit.view",
  ],
  marketing: [
    "properties.view",
    "analytics.view",
    "analytics.export",
  ],
  content: ["properties.view", "locations.manage", "analytics.view"],
  security: [
    "properties.view",
    "properties.suspend",
    "users.view",
    "users.suspend",
    "verification.view",
    "analytics.view",
    "audit.view",
    "audit.export",
    "settings.view",
  ],
  admin: ALL_PERMISSIONS.filter(
    (permission) =>
      permission !== "roles.assign" &&
      permission !== "roles.revoke" &&
      permission !== "settings.configure" &&
      permission !== "refunds.approve",
  ),
  district_admin: [
    "properties.view",
    "verification.view",
    "support.view",
    "staff.view",
    "analytics.view",
    "audit.view",
  ],
  province_admin: [
    "properties.view",
    "verification.view",
    "support.view",
    "support.assign",
    "staff.view",
    "staff.assign",
    "analytics.view",
    "audit.view",
  ],
  national_admin: [
    "properties.view",
    "verification.view",
    "support.view",
    "support.assign",
    "staff.view",
    "staff.assign",
    "analytics.view",
    "analytics.export",
    "audit.view",
    "settings.view",
  ],
  superadmin: ALL_PERMISSIONS,
};

export const STAFF_ROLES: { value: StaffRole; label: string; department: string }[] = [
  { value: "moderator", label: "Property moderator", department: "Property moderation" },
  { value: "verification", label: "Verification officer", department: "Identity and property verification" },
  { value: "support", label: "Customer support agent", department: "Customer support" },
  { value: "finance", label: "Finance officer", department: "Finance and payments" },
  { value: "operations", label: "Operations manager", department: "Operations management" },
  { value: "marketing", label: "Marketing and growth", department: "Marketing and growth" },
  { value: "content", label: "Content and location manager", department: "Content and location management" },
  { value: "security", label: "Security and fraud investigator", department: "Security and fraud investigation" },
  { value: "district_admin", label: "District administrator", department: "District administration" },
  { value: "province_admin", label: "Province administrator", department: "Provincial administration" },
  { value: "national_admin", label: "National administrator", department: "National administration" },
  { value: "admin", label: "Administrator", department: "Administration" },
  { value: "superadmin", label: "Super administrator", department: "Administration" },
];

export const STAFF_DEPARTMENTS = [
  "Property moderation",
  "Identity and property verification",
  "Customer support",
  "Finance and payments",
  "Operations management",
  "Marketing and growth",
  "Content and location management",
  "Security and fraud investigation",
  "District administration",
  "Provincial administration",
  "National administration",
  "Administration",
];

export const ADMIN_LEVELS: { value: AdminLevel; label: string }[] = [
  { value: "superadmin", label: "SuperAdmin" },
  { value: "national", label: "National administrator" },
  { value: "province", label: "Province administrator" },
  { value: "district", label: "District administrator" },
];

export function isStaffRole(value: string): value is StaffRole {
  return STAFF_ROLES.some((role) => role.value === value);
}

export function isAdminLevel(value: string): value is AdminLevel {
  return ADMIN_LEVELS.some((level) => level.value === value);
}

export function isPermission(value: string): value is Permission {
  return PERMISSION_SET.has(value);
}

export function parsePermissions(raw: string | null | undefined): Permission[] {
  if (!raw || raw === "role") return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Permission =>
        typeof item === "string" && isPermission(item),
    );
  } catch {
    return [];
  }
}

export function effectivePermissions(
  role: StaffRole,
  raw: string | null | undefined,
): Permission[] {
  return raw && raw !== "role"
    ? parsePermissions(raw)
    : ROLE_PERMISSIONS[role];
}

export function hasPermission(
  role: StaffRole,
  permission: Permission,
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function sessionCan(
  session: StaffSession,
  permission: Permission,
): boolean {
  return session.permissions.includes(permission);
}

export function sessionHasAny(
  session: StaffSession,
  permissions: Permission[],
): boolean {
  return permissions.some((permission) => sessionCan(session, permission));
}

export function canAccessGeography(
  session: StaffSession,
  target: { provinceCode: number | null; districtCode: number | null },
): boolean {
  if (session.isBootstrap || !session.staffId) return true;
  if (session.adminLevel === "superadmin" || session.adminLevel === "national") {
    return true;
  }
  if (!target.provinceCode) return false;
  return session.scopes.some((scope) => {
    if (scope.level === "district") {
      return (
        scope.districtCode != null && scope.districtCode === target.districtCode
      );
    }
    return scope.provinceCode === target.provinceCode;
  });
}

export function roleLabel(role: StaffRole): string {
  return STAFF_ROLES.find((item) => item.value === role)?.label ?? role;
}

export function adminLevelLabel(level: AdminLevel): string {
  return ADMIN_LEVELS.find((item) => item.value === level)?.label ?? level;
}

function secret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ??
    process.env.ADMIN_PASSWORD ??
    "inzu-dev-secret"
  );
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function adminToken(): string {
  return createHmac("sha256", secret()).update("inzu-admin-v1").digest("hex");
}

export function verifyPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  return expected.length > 0 && safeEqual(input, expected);
}

function sign(payload: string): string {
  return createHmac("sha256", secret())
    .update(`staff:${payload}`)
    .digest("base64url");
}

export function createStaffSessionValue(
  staffId: string,
  sessionVersion: number,
): string {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE;
  const payload = `${staffId}.${sessionVersion}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function readStaffSessionValue(
  value: string | undefined,
): { staffId: string; sessionVersion: number; expires: number } | null {
  if (!value) return null;
  if (safeEqual(value, adminToken())) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [staffId, versionRaw, expiresRaw, signature] = parts;
  const sessionVersion = Number(versionRaw);
  const expires = Number(expiresRaw);
  if (
    !staffId ||
    !Number.isInteger(sessionVersion) ||
    !Number.isFinite(expires)
  ) {
    return null;
  }
  if (expires < Math.floor(Date.now() / 1000)) return null;
  if (!safeEqual(signature, sign(`${staffId}.${versionRaw}.${expiresRaw}`))) {
    return null;
  }
  return { staffId, sessionVersion, expires };
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const store = await cookies();
  await io();
  const value = store.get(ADMIN_COOKIE)?.value;
  if (!value) return null;

  if (safeEqual(value, adminToken())) {
    return {
      staffId: null,
      name: "System owner",
      role: "superadmin",
      email: null,
      department: "Administration",
      adminLevel: "superadmin",
      permissions: ALL_PERMISSIONS,
      scopes: [],
      mfaRequired: false,
      mfaEnabled: false,
      isBootstrap: true,
    };
  }

  const parsed = readStaffSessionValue(value);
  if (!parsed) return null;

  const member = await db.query.staff.findFirst({
    where: eq(staff.id, parsed.staffId),
    columns: {
      id: true,
      name: true,
      role: true,
      email: true,
      department: true,
      adminLevel: true,
      permissions: true,
      customRoleId: true,
      isActive: true,
      invitationStatus: true,
      sessionVersion: true,
      mfaRequired: true,
      mfaEnabled: true,
      accessExpiresAt: true,
    },
  });
  if (
    !member ||
    !member.isActive ||
    member.invitationStatus === "revoked" ||
    member.sessionVersion !== parsed.sessionVersion
  ) {
    return null;
  }
  if (member.accessExpiresAt && member.accessExpiresAt < new Date()) {
    return null;
  }

  const scopes = await db
    .select({
      level: staffGeographicScopes.level,
      provinceCode: staffGeographicScopes.provinceCode,
      districtCode: staffGeographicScopes.districtCode,
    })
    .from(staffGeographicScopes)
    .where(eq(staffGeographicScopes.staffId, member.id));

  const roleDefaultLevel: Partial<Record<StaffRole, AdminLevel>> = {
    superadmin: "superadmin",
    national_admin: "national",
    province_admin: "province",
    district_admin: "district",
  };
  const adminLevel = isAdminLevel(member.adminLevel)
    ? member.adminLevel
    : roleDefaultLevel[member.role] ?? (member.role === "superadmin" ? "superadmin" : "national");

  const customRole = member.customRoleId
    ? await db.query.customRoles.findFirst({
        where: and(
          eq(customRoles.id, member.customRoleId),
          eq(customRoles.isActive, true),
        ),
        columns: { permissions: true },
      })
    : null;

  return {
    staffId: member.id,
    name: member.name,
    role: member.role,
    email: member.email,
    department: member.department,
    adminLevel,
    permissions: customRole
      ? parsePermissions(customRole.permissions)
      : effectivePermissions(member.role, member.permissions),
    scopes: scopes
      .filter(
        (scope): scope is StaffScope =>
          (scope.level === "province" || scope.level === "district") &&
          scope.provinceCode != null,
      )
      .map((scope) => ({
        level: scope.level,
        provinceCode: scope.provinceCode,
        districtCode: scope.districtCode,
      })),
    mfaRequired: member.mfaRequired,
    mfaEnabled: member.mfaEnabled,
    isBootstrap: false,
  };
}

export async function isAdmin(): Promise<boolean> {
  return (await getStaffSession()) !== null;
}

export function normalizeIdentifier(raw: string): string {
  const value = raw.trim();
  if (/^[+0-9 ()-]+$/.test(value)) return value.replace(/\D/g, "");
  return value.toLowerCase();
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPasswordHash(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return (
    expected.length === actual.length && timingSafeEqual(expected, actual)
  );
}

export function createStaffPassword(): string {
  return randomBytes(9).toString("base64url");
}

export function createInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHmac("sha256", secret()).update(`invite:${token}`).digest("hex");
}
