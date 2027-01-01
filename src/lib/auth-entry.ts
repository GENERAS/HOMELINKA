import { eq, or } from "drizzle-orm";

import { db } from "@/db";
import { userRoles, users } from "@/db/schema";
import { canAccessDistrictAdmin } from "@/lib/district-admin";
import { canAccessFinance } from "@/lib/finance";
import { getLandlordContext } from "@/lib/landlord-auth";
import { canAccessContent } from "@/lib/content-location";
import { canAccessMarketing } from "@/lib/marketing";
import { canAccessSecurity } from "@/lib/security-fraud";
import { canAccessModerator } from "@/lib/moderator";
import { canAccessNationalAdmin } from "@/lib/national-admin";
import { canAccessOperations } from "@/lib/operations";
import { canAccessProvinceAdmin } from "@/lib/province-admin";
import { getSeekerSession } from "@/lib/seeker-session";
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
  | "finance"
  | "operations"
  | "district"
  | "province"
  | "national"
  | "marketing"
  | "content"
  | "security"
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
  if (canAccessFinance(session)) {
    workspaces.push({
      key: "finance",
      label: "Finance",
      description: "Reconcile payments and review refunds.",
      href: "/finance",
      section: "staff",
    });
  }
  if (canAccessOperations(session)) {
    workspaces.push({
      key: "operations",
      label: "Operations",
      description: "Coordinate daily queues, escalations, and incidents.",
      href: "/operations",
      section: "staff",
    });
  }
  if (canAccessDistrictAdmin(session)) {
    workspaces.push({
      key: "district",
      label: "District admin",
      description: "Oversee district properties, complaints, and escalations.",
      href: "/district",
      section: "staff",
    });
  }
  if (canAccessProvinceAdmin(session)) {
    workspaces.push({
      key: "province",
      label: "Province admin",
      description: "Compare districts and coordinate provincial operations.",
      href: "/province",
      section: "staff",
    });
  }
  if (canAccessNationalAdmin(session)) {
    workspaces.push({
      key: "national",
      label: "National admin",
      description: "Monitor nationwide activity, policy, and regional oversight.",
      href: "/national",
      section: "staff",
    });
  }
  if (canAccessMarketing(session)) {
    workspaces.push({
      key: "marketing",
      label: "Marketing & growth",
      description: "Review campaigns, acquisition, conversion, and consent.",
      href: "/marketing",
      section: "staff",
    });
  }
  if (canAccessContent(session)) {
    workspaces.push({
      key: "content",
      label: "Content & locations",
      description: "Review location data, corrections, and content sources.",
      href: "/content",
      section: "staff",
    });
  }
  if (canAccessSecurity(session)) {
    workspaces.push({
      key: "security",
      label: "Security & fraud",
      description: "Review suspicious activity, investigations, and restrictions.",
      href: "/security",
      section: "staff",
    });
  }
  if (
    sessionCan(session, "analytics.view") ||
    sessionCan(session, "settings.view") ||
    sessionCan(session, "staff.view") ||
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
  const [staffSession, identity] = await Promise.all([
    getStaffSession(),
    getSeekerSession(),
  ]);

  const workspaces: EntryWorkspace[] = staffSession
    ? staffWorkspaces(staffSession)
    : [];

  if (identity) {
    const user = await db.query.users.findFirst({
      where:
        identity.channel === "phone"
          ? or(eq(users.phoneNumber, identity.value), eq(users.email, identity.value))
          : eq(users.email, identity.value),
      columns: { id: true, status: true, phoneNumber: true },
    });

    if (user?.status === "active") {
      const roles = await db
        .select({ role: userRoles.role })
        .from(userRoles)
        .where(eq(userRoles.userId, user.id));

      const roleValues = roles.map((row) => row.role);
      const landlordContext = user.phoneNumber && !user.phoneNumber.startsWith("email:")
        ? await getLandlordContext(user.phoneNumber)
        : null;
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
