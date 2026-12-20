import Link from "next/link";

import { scopeLabel } from "@/lib/moderator";
import {
  PERMISSION_CATALOG,
  adminLevelLabel,
  getStaffSession,
  roleLabel,
} from "@/lib/staff-auth";

import { Badge, Card, PageHeader } from "../ui";

export const metadata = { title: "Profile and access" };

export default async function ModeratorProfilePage() {
  const session = await getStaffSession();
  if (!session) return null;

  const permissionLabels = PERMISSION_CATALOG.filter((item) =>
    session.permissions.includes(item.value),
  );
  const canOpenAdmin = ["admin", "superadmin"].includes(session.role);

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Profile and access"
        description="This is the staff identity and permission set used for every moderation decision you make."
        actions={
          <>
            {canOpenAdmin && (
              <Link
                href="/admin"
                className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
              >
                Admin console
              </Link>
            )}
            <form action="/api/admin/logout" method="post">
              <button
                type="submit"
                className="inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#B83824] hover:border-red-300 hover:bg-red-50"
              >
                Sign out
              </button>
            </form>
          </>
        }
      />

      <div className="grid gap-4 px-4 py-5 sm:px-6 lg:grid-cols-3 lg:px-8">
        <Card>
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-[#E6F3F0] text-sm font-black text-[#087E73]">
              {session.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part.charAt(0).toUpperCase())
                .join("")}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-[#26332F]">
                {session.name}
              </p>
              <p className="truncate text-[11px] text-[#78847F]">
                {session.email ?? "No email on record"}
              </p>
            </div>
          </div>
          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#78847F]">Role</dt>
              <dd className="font-semibold text-[#26332F]">
                {roleLabel(session.role)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78847F]">Department</dt>
              <dd className="text-right font-semibold text-[#26332F]">
                {session.department ?? "-"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78847F]">Access level</dt>
              <dd className="font-semibold text-[#26332F]">
                {adminLevelLabel(session.adminLevel)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78847F]">MFA</dt>
              <dd className="font-semibold text-[#26332F]">
                {session.mfaEnabled
                  ? "Enabled"
                  : session.mfaRequired
                    ? "Required, not enabled"
                    : "Not enabled"}
              </dd>
            </div>
          </dl>
          {session.isBootstrap && (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-900">
              You are signed in with the platform owner bootstrap session. It
              has full permissions and no staff record, so assignments claimed
              in this mode are stored as unassigned reviews.
            </p>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">
            Review area
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge tone="teal">{scopeLabel(session)}</Badge>
            {session.isBootstrap && <Badge tone="amber">Owner access</Badge>}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-[#78847F]">
            You can only see and act on listings and reports inside this area.
            Contact an administrator if a district or province is missing.
          </p>
          {session.scopes.length > 0 && !session.isBootstrap && (
            <ul className="mt-3 space-y-1.5">
              {session.scopes.map((scope) => (
                <li
                  key={`${scope.level}-${scope.provinceCode}-${scope.districtCode ?? "all"}`}
                  className="rounded-lg border border-[#E5EAE7] bg-[#F7F8F7] px-3 py-2 text-[11px] font-semibold text-[#5C6964]"
                >
                  {scope.level === "district"
                    ? `District ${scope.districtCode}`
                    : `Province ${scope.provinceCode}`}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">
            What you can do
          </h2>
          <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
            Permissions are assigned by an administrator and apply to this
            dashboard.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {permissionLabels.map((item) => (
              <span
                key={item.value}
                className="rounded-full bg-[#F1F4F2] px-2 py-1 text-[10px] font-bold text-[#5C6964]"
              >
                {item.label}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-[#78847F]">
            Refunds, user changes and platform settings are outside this role.
          </p>
        </Card>
      </div>
    </>
  );
}
