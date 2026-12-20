import { eq } from "drizzle-orm";

import { db } from "@/db";
import { userRoles, users } from "@/db/schema";
import { getLandlordContext } from "@/lib/landlord-auth";
import { canAccessModerator } from "@/lib/moderator";
import { getSeekerPhone } from "@/lib/seeker-session";
import {
  getStaffSession,
  sessionCan,
  type StaffSession,
} from "@/lib/staff-auth";
import { canAccessSupport } from "@/lib/support";
import { canAccessVerification } from "@/lib/verification";

export type EntryWorkspaceKey =
  | "renter"
  | "landlord"
  | "moderator"
  | "verification"
  | "support"
  | "admin";

export type EntryWorkspace = {
  key: EntryWorkspaceKey;
  label: string;
  description: string;
  href: string;
  section: "personal" | "staff";
};

const PUBLIC_RETURN_PREFIXES = [
  "/areas",
  "/about",
  "/account",
  "/contact",
  "/faq",
  "/for-landlords",
  "/help",
  "/how-it-works",
  "/list-property",
  "/listings/",
  "/locations",
  "/map",
  "/privacy",
  "/property-types",
  "/restore",
  "/safety",
  "/saved",
  "/terms",
  "/unlocks",
];

function staffWorkspaces(session: StaffSession): EntryWorkspace[] {
  const workspaces: EntryWorkspace[] = [];

  if (canAccessModerator(session)) {
    workspaces.push({
      key: "moderator",
      label: "Property moderation",
      description: "Review submitted rooms and queue decisions.",
      href: "/moderator",
      section: "staff",
    });
  }
  if (canAccessVerification(session)) {
    workspaces.push({
      key: "verification",
      label: "Verification",
      description: "Review landlord and property evidence.",
      href: "/verification",
      section: "staff",
    });
  }
  if (canAccessSupport(session)) {
    workspaces.push({
      key: "support",
      label: "Customer support",
      description: "Work through reports and support requests.",
      href: "/support",
      section: "staff",
    });
  }
  if (
    sessionCan(session, "analytics.view") ||
    sessionCan(session, "settings.view") ||
    sessionCan(session, "staff.view") ||
    sessionCan(session, "payments.view") ||
    sessionCan(session, "locations.manage")
  ) {
    workspaces.push({
      key: "admin",
      label: "Admin console",
      description: "Open the permission-gated administration console.",
      href: "/admin",
      section: "staff",
    });
  }

  return workspaces;
}

export async function getEntryWorkspaces(): Promise<EntryWorkspace[]> {
  const [staffSession, phone] = await Promise.all([
    getStaffSession(),
    getSeekerPhone(),
  ]);

  const workspaces: EntryWorkspace[] = staffSession
    ? staffWorkspaces(staffSession)
    : [];

  if (phone) {
    const user = await db.query.users.findFirst({
      where: eq(users.phoneNumber, phone),
      columns: { id: true, status: true },
    });

    if (user?.status === "active") {
      const roles = await db
        .select({ role: userRoles.role })
        .from(userRoles)
        .where(eq(userRoles.userId, user.id));

      const roleValues = roles.map((row) => row.role);
      const landlordContext = await getLandlordContext(phone);
      const hasLandlordRole = roleValues.some(
        (role) => role === "landlord" || role === "representative",
      );
      const hasMembership = Boolean(
        landlordContext?.memberships.some(
          (membership) =>
            membership.status === "active" || membership.status === "invited",
        ),
      );

      if (roleValues.includes("renter")) {
        workspaces.push({
          key: "renter",
          label: "My rental journey",
          description: "Saved homes, unlocks and account details.",
          href: "/account",
          section: "personal",
        });
      }
      if (hasLandlordRole || hasMembership) {
        workspaces.push({
          key: "landlord",
          label: "Landlord portfolio",
          description: "Manage properties and team access.",
          href: "/landlord",
          section: "personal",
        });
      }
    }
  }

  return Array.from(
    new Map(workspaces.map((workspace) => [workspace.href, workspace])).values(),
  );
}

export function normalizeEntryNext(
  value: string | string[] | undefined,
  allowedHrefs: string[],
): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  if (value.startsWith("//") || value.includes("\\")) return null;

  const parsed = new URL(value, "http://localhost");
  if (parsed.origin !== "http://localhost") return null;

  const allowed = allowedHrefs.some(
    (href) =>
      parsed.pathname === href || parsed.pathname.startsWith(`${href}/`),
  );
  const publicReturn =
    parsed.pathname === "/" ||
    PUBLIC_RETURN_PREFIXES.some(
      (prefix) =>
        parsed.pathname === prefix ||
        parsed.pathname.startsWith(`${prefix}/`),
    );

  if (!allowed && !publicReturn) return null;
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
