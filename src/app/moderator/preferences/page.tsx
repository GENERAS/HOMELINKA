import Link from "next/link";

import { moderatorPermissions, scopeLabel } from "@/lib/moderator";
import { getStaffSession, roleLabel } from "@/lib/staff-auth";

import { Badge, Card, PageHeader } from "../ui";

export const metadata = { title: "Moderator preferences" };

export default async function ModeratorPreferencesPage() {
  const session = await getStaffSession();
  if (!session) return null;
  const permissions = moderatorPermissions(session);

  const alerts = [
    {
      label: "Assigned review alerts",
      description: "Show active reviews you claimed in the notifications view.",
      enabled: true,
    },
    {
      label: "Renter report alerts",
      description: "Show open renter reports for listings in your scope.",
      enabled: permissions.canView,
    },
    {
      label: "Flagged listing alerts",
      description: "Show listings flagged by reports, the system or escalation.",
      enabled: permissions.canView,
    },
    {
      label: "Correction reminders",
      description: "Show listings waiting for landlord corrections.",
      enabled: permissions.canView,
    },
    {
      label: "Email delivery",
      description:
        "Staff email delivery is managed by a platform administrator and is not configured for this workspace.",
      enabled: false,
    },
    {
      label: "Desktop notifications",
      description:
        "Browser push delivery is not configured for moderator accounts yet.",
      enabled: false,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Preferences"
        description="Review which work alerts are available to your account and how moderation defaults are applied."
        actions={
          <Link
            href="/moderator/notifications"
            className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
          >
            Open notifications
          </Link>
        }
      />

      <div className="grid gap-4 px-4 py-5 sm:px-6 lg:grid-cols-3 lg:px-8">
        <Card className="lg:col-span-2">
          <h2 className="text-sm font-black text-[#26332F]">
            Notification preferences
          </h2>
          <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
            These preferences describe the alerts currently available in the
            moderator dashboard. Changes to delivery channels require an
            administrator because staff notifications are tied to workspace
            policy.
          </p>
          <ul className="mt-3 divide-y divide-[#F1F4F2]">
            {alerts.map((item) => (
              <li
                key={item.label}
                className="flex flex-wrap items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#26332F]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 max-w-xl text-[11px] leading-5 text-[#78847F]">
                    {item.description}
                  </p>
                </div>
                <Badge tone={item.enabled ? "teal" : "gray"}>
                  {item.enabled ? "Enabled" : "Not configured"}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Review defaults
            </h2>
            <dl className="mt-2 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Queue order</dt>
                <dd className="font-semibold text-[#26332F]">Oldest first</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Approval checklist</dt>
                <dd className="font-semibold text-[#26332F]">Required</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Self-approval</dt>
                <dd className="font-semibold text-[#26332F]">Blocked</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Decision history</dt>
                <dd className="font-semibold text-[#26332F]">Append-only</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">Your access</h2>
            <dl className="mt-2 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Role</dt>
                <dd className="font-semibold text-[#26332F]">
                  {roleLabel(session.role)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Scope</dt>
                <dd className="text-right font-semibold text-[#26332F]">
                  {scopeLabel(session)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Approve</dt>
                <dd className="font-semibold text-[#26332F]">
                  {permissions.canApprove ? "Allowed" : "Not allowed"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Reject</dt>
                <dd className="font-semibold text-[#26332F]">
                  {permissions.canReject ? "Allowed" : "Not allowed"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#78847F]">Suspend</dt>
                <dd className="font-semibold text-[#26332F]">
                  {permissions.canSuspend ? "Allowed" : "Not allowed"}
                </dd>
              </div>
            </dl>
            <Link
              href="/moderator/profile"
              className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73]"
            >
              View profile and access
            </Link>
          </Card>
        </div>
      </div>
    </>
  );
}
