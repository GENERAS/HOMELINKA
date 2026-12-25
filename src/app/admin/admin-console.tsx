"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { LocationPicker } from "@/components/location-picker";
import { PROPERTY_TYPES, propertyTypeLabel } from "@/lib/listings";

type Kpis = {
  revenueToday: number;
  unlocksToday: number;
  activeListings: number;
  openReports: number;
  revenueWeek: number;
  unlocksWeek: number;
  views: number;
  conversionPct: number;
  pendingPayments: number;
  failedPayments: number;
};

type Pending = {
  id: string;
  title: string;
  neighborhood: string;
  propertyType: string;
  rentRwf: number;
  accommodationMode?: string;
  nightlyRateRwf?: number | null;
  landlordName: string;
  landlordPhone: string;
  flagged: boolean;
  flagReason: string | null;
};

type Active = {
  id: string;
  title: string;
  neighborhood: string;
  status: string;
  isFeatured: boolean;
  expiresAt: string | null;
  viewCount: number;
  propertyVerifiedAt: string | null;
  identityVerifiedAt: string | null;
  moderationNote: string | null;
};

type StaffRow = {
  id: string;
  name: string;
  identifier: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

type AuditRow = {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: string | null;
  createdAt: string;
};

type ReportRow = {
  id: string;
  listingTitle: string;
  landlordPhone: string;
  seekerPhone: string;
  reason: string;
};

type DemandRow = {
  name: string;
  searches: number;
  zeroResults: number;
  avgResults: number;
};

const TABS = [
  { key: "add", label: "Add listing", permission: "properties.create" },
  { key: "pending", label: "Pending", permission: "properties.view" },
  { key: "active", label: "Active", permission: "properties.view" },
  { key: "reports", label: "Reports", permission: "properties.view" },
  { key: "demand", label: "Demand", permission: "analytics.view" },
  { key: "audit", label: "Audit", permission: "audit.view" },
  { key: "team", label: "Team", permission: "staff.view" },
  { key: "security", label: "Security", permission: "" },
] as const;

const ROLE_OPTIONS = [
  { value: "moderator", label: "Moderator" },
  { value: "verification", label: "Verification officer" },
  { value: "support", label: "Support agent" },
  { value: "finance", label: "Finance officer" },
  { value: "operations", label: "Operations officer" },
  { value: "marketing", label: "Marketing officer" },
  { value: "content", label: "Content officer" },
  { value: "security", label: "Security officer" },
  { value: "admin", label: "Administrator" },
  { value: "superadmin", label: "Super administrator" },
] as const;

type Tab = (typeof TABS)[number]["key"];

export function AdminConsole({
  member,
  permissions,
  kpis,
  pending,
  activeListings,
  reports,
  audit,
  staff,
  demand,
}: {
  member: { name: string; role: string; label: string };
  permissions: string[];
  kpis: Kpis;
  pending: Pending[];
  activeListings: Active[];
  reports: ReportRow[];
  audit: AuditRow[];
  staff: StaffRow[];
  demand: { districts: DemandRow[]; sectors: DemandRow[] };
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(
    null,
  );
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [mfaSetup, setMfaSetup] = useState<{
    secret: string;
    otpauthUrl: string;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const can = (permission: string) => permissions.includes(permission);
  const tabs = TABS.filter(
    (item) => !item.permission || can(item.permission),
  );
  const activeTab =
    tab && tabs.some((item) => item.key === tab) ? tab : tabs[0]?.key;

  async function act(
    key: string,
    payload: Record<string, unknown>,
  ): Promise<boolean> {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Action failed.");
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("Network error.");
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function staffAct(
    key: string,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown> | null> {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Action failed.");
        return null;
      }
      router.refresh();
      return data;
    } catch {
      setError("Network error.");
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function createStaff(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const data = await staffAct("staff-create", {
      type: "staff_create",
      name: form.get("name"),
      identifier: form.get("identifier"),
      role: form.get("role"),
      adminLevel: form.get("adminLevel"),
      provinceCode: form.get("provinceCode") || undefined,
      districtCode: form.get("districtCode") || undefined,
    });
    if (data?.inviteUrl) {
      setInviteUrl(String(data.inviteUrl));
      setError(null);
      formEl.reset();
    }
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const data = await staffAct("password-change", {
      type: "staff_change_password",
      currentPassword: form.get("currentPassword"),
      newPassword: form.get("newPassword"),
    });
    if (data) {
      setNotice("Password changed.");
      formEl.reset();
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  async function createListing(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const ok = await act("create", {
      type: "create",
      title: form.get("title"),
      landlordName: form.get("landlordName"),
      landlordPhone: form.get("landlordPhone"),
      provinceCode: form.get("provinceCode"),
      districtCode: form.get("districtCode"),
      sectorCode: form.get("sectorCode"),
      cellCode: form.get("cellCode"),
      villageCode: form.get("villageCode"),
      propertyType: form.get("propertyType"),
      rentRwf: Number(form.get("rentRwf")),
      depositMonths: Number(form.get("depositMonths")),
      waterType: form.get("waterType"),
      electricityType: form.get("electricityType"),
      walkToRoadMins: form.get("walkToRoadMins")
        ? Number(form.get("walkToRoadMins"))
        : null,
      publicDescription: form.get("publicDescription"),
      hiddenDirections: form.get("hiddenDirections"),
    });
    if (ok) {
      formEl.reset();
      setPickerKey((k) => k + 1);
    }
  }

  const field =
    "min-h-11 w-full rounded-lg border border-border-strong px-2.5 py-2 text-sm outline-none focus:border-brand-500  ";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-ink ">
            Staff workspace
          </h1>
          <p className="text-xs text-muted">
            {member.name} - {member.label}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-xs font-semibold text-secondary hover:bg-surface-muted  "
        >
          Log out
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          {
            permission: "payments.view",
            label: "Revenue today",
            value: `${kpis.revenueToday.toLocaleString("en-US")} RWF`,
          },
          {
            permission: "payments.view",
            label: "Unlocks today",
            value: String(kpis.unlocksToday),
          },
          {
            permission: "properties.view",
            label: "Active listings",
            value: String(kpis.activeListings),
          },
          {
            permission: "properties.view",
            label: "Open reports",
            value: String(kpis.openReports),
          },
          {
            permission: "payments.view",
            label: "Revenue 7d",
            value: `${kpis.revenueWeek.toLocaleString("en-US")} RWF`,
          },
          {
            permission: "payments.view",
            label: "Unlocks 7d",
            value: String(kpis.unlocksWeek),
          },
          {
            permission: "properties.view",
            label: "Listing views",
            value: kpis.views.toLocaleString("en-US"),
          },
          {
            permission: "properties.view",
            label: "View-to-unlock",
            value: `${kpis.conversionPct.toFixed(1)}%`,
          },
          {
            permission: "payments.view",
            label: "Pending payments",
            value: String(kpis.pendingPayments),
          },
          {
            permission: "payments.view",
            label: "Failed payments",
            value: String(kpis.failedPayments),
          },
        ]
          .filter((item) => can(item.permission))
          .map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-border bg-white p-3  "
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {item.label}
              </p>
              <p className="text-lg font-bold text-ink ">
                {item.value}
              </p>
            </div>
          ))}
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-surface-muted p-1 ">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={
              "inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-semibold transition-colors " +
              (activeTab === item.key
                ? "bg-white text-brand-600 shadow-sm  "
                : "text-muted")
            }
          >
            {item.label}
            {item.key === "pending" && pending.length > 0 && ` (${pending.length})`}
            {item.key === "reports" && reports.length > 0 && ` (${reports.length})`}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {notice && (
        <p className="text-sm text-brand-600 ">
          {notice}
        </p>
      )}

      {activeTab === "add" && (
        <form onSubmit={createListing} className="space-y-2">
          <input name="title" placeholder="Title" required className={field} />
          <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
            <input
              name="landlordName"
              placeholder="Landlord name"
              required
              className={field}
            />
            <input
              name="landlordPhone"
              placeholder="0788 123 456"
              required
              className={field}
            />
          </div>
          <div key={pickerKey}>
            <LocationPicker
              fieldClass={field}
              labelClass="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted"
            />
          </div>
          <select name="propertyType" required className={field}>
            {PROPERTY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
            <input
              name="rentRwf"
              type="number"
              min={1}
              placeholder="Rent RWF"
              required
              className={field}
            />
            <input
              name="depositMonths"
              type="number"
              min={0}
              defaultValue={1}
              placeholder="Deposit months"
              className={field}
            />
          </div>
          <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
            <input name="waterType" placeholder="Water (inside / shared tap)" className={field} />
            <input
              name="electricityType"
              placeholder="Cashpower (separate / shared)"
              className={field}
            />
          </div>
          <input
            name="walkToRoadMins"
            type="number"
            min={0}
            placeholder="Walk to tarmac (min)"
            className={field}
          />
          <textarea
            name="publicDescription"
            placeholder="Public description"
            rows={2}
            className={field}
          />
          <textarea
            name="hiddenDirections"
            placeholder="Hidden directions (revealed after unlock)"
            rows={2}
            className={field}
          />
          <button
            type="submit"
            disabled={busy === "create"}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {busy === "create" ? "Publishing..." : "Publish as available"}
          </button>
        </form>
      )}

      {activeTab === "pending" &&
        (pending.length === 0 ? (
          <Empty text="No pending submissions." />
        ) : (
          pending.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-border bg-white p-3  "
            >
              <p className="font-semibold text-ink ">
                {p.title}
              </p>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <span>{p.neighborhood}  -  {propertyTypeLabel(p.propertyType)}  -{" "}
                {(p.accommodationMode === "short_stay" && p.nightlyRateRwf != null
                  ? p.nightlyRateRwf
                  : p.rentRwf).toLocaleString("en-US")} RWF{" "}
                / {p.accommodationMode === "short_stay" ? "night" : "month"}  -  {p.landlordName} (
                {p.landlordPhone})</span>
                <AccommodationBadge mode={p.accommodationMode} />
              </p>
              {p.flagged && (
                <p className="mt-1 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800  ">
                  Flagged: {p.flagReason ?? "review carefully"}
                </p>
              )}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void act(`approve-${p.id}`, { type: "approve", listingId: p.id })
                  }
                  disabled={busy === `approve-${p.id}`}
                  className="inline-flex min-h-11 items-center rounded-lg bg-brand-500 px-3 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  Approve & publish
                </button>
                <RejectControl
                  busy={busy === `reject-${p.id}`}
                  onReject={(note) =>
                    void act(`reject-${p.id}`, {
                      type: "reject",
                      listingId: p.id,
                      note,
                    })
                  }
                />
              </div>
            </div>
          ))
        ))}

      {activeTab === "active" &&
        (activeListings.length === 0 ? (
          <Empty text="No active listings." />
        ) : (
          activeListings.map((l) => (
            <div
              key={l.id}
              className="rounded-xl border border-border bg-white p-3  "
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink ">
                    {l.title}
                  </p>
                  <p className="text-xs text-muted">
                    {l.neighborhood} - {l.status}
                    {l.isFeatured ? " - featured" : ""} - {l.viewCount} views
                  </p>
                  <p className="text-xs text-muted">
                    Identity {l.identityVerifiedAt ? "checked" : "not checked"} /
                    property {l.propertyVerifiedAt ? "checked" : "not checked"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-secondary  ">
                  {l.status}
                </span>
              </div>
              {l.moderationNote && (
                <p className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800  ">
                  Correction note: {l.moderationNote}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                {l.status === "under_review" && (
                  <ActionBtn
                    label="Approve correction"
                    onClick={() =>
                      void act(`approve-${l.id}`, {
                        type: "approve",
                        listingId: l.id,
                      })
                    }
                    busy={busy === `approve-${l.id}`}
                  />
                )}
                <ActionBtn
                  label="Renew +14d"
                  onClick={() =>
                    void act(`renew-${l.id}`, { type: "renew", listingId: l.id })
                  }
                  busy={busy === `renew-${l.id}`}
                />
                <ActionBtn
                  label="Mark rented"
                  onClick={() =>
                    void act(`rented-${l.id}`, { type: "rented", listingId: l.id })
                  }
                  busy={busy === `rented-${l.id}`}
                />
                <ActionBtn
                  label={l.isFeatured ? "Unfeature" : "Feature"}
                  onClick={() =>
                    void act(`feature-${l.id}`, { type: "feature", listingId: l.id })
                  }
                  busy={busy === `feature-${l.id}`}
                />
                <ActionBtn
                  label="Verify identity"
                  onClick={() =>
                    void act(`identity-${l.id}`, {
                      type: "verify_identity",
                      listingId: l.id,
                    })
                  }
                  busy={busy === `identity-${l.id}`}
                />
                <ActionBtn
                  label="Verify property"
                  onClick={() =>
                    void act(`property-${l.id}`, {
                      type: "verify_property",
                      listingId: l.id,
                    })
                  }
                  busy={busy === `property-${l.id}`}
                />
                <ActionBtn
                  label="Clear checks"
                  onClick={() =>
                    void act(`clear-${l.id}`, {
                      type: "clear_verification",
                      listingId: l.id,
                    })
                  }
                  busy={busy === `clear-${l.id}`}
                />
              </div>
            </div>
          ))
        ))}

      {activeTab === "reports" &&
        (reports.length === 0 ? (
          <Empty text="No open reports." />
        ) : (
          reports.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-border bg-white p-3  "
            >
              <p className="font-semibold text-ink ">
                {r.listingTitle}
              </p>
              <p className="text-xs text-muted">
                Reason: {r.reason}  -  reported by {r.seekerPhone}  -  landlord{" "}
                {r.landlordPhone}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {can("properties.reject") && can("refunds.approve") && (
                  <ActionBtn
                    label="Confirm taken & credit seeker"
                    onClick={() => {
                      if (
                        !window.confirm(
                          "Confirm this room was rented and credit the seeker? This changes payment state.",
                        )
                      ) {
                        return;
                      }
                      void act(`confirm-${r.id}`, {
                        type: "report_confirm",
                        reportId: r.id,
                      });
                    }}
                    busy={busy === `confirm-${r.id}`}
                  />
                )}
                {can("properties.reject") && (
                  <ActionBtn
                    label="Dismiss"
                    onClick={() =>
                      void act(`dismiss-${r.id}`, {
                        type: "report_dismiss",
                        reportId: r.id,
                      })
                    }
                    busy={busy === `dismiss-${r.id}`}
                  />
                )}
                {can("users.suspend") && (
                  <ActionBtn
                    label="Ban broker"
                    onClick={() => {
                      if (
                        !window.confirm(
                          "Block this landlord phone from listing again? Confirm the report first.",
                        )
                      ) {
                        return;
                      }
                      void act(`ban-${r.id}`, { type: "ban", reportId: r.id });
                    }}
                    busy={busy === `ban-${r.id}`}
                  />
                )}
              </div>
            </div>
          ))
        ))}

      {activeTab === "demand" && (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            Anonymous searches in the last 7 days, grouped by area. Zero-result
            searches show where seekers want rooms that are not listed yet.
          </p>
          <DemandTable title="Top districts" rows={demand.districts} />
          <DemandTable title="Top sectors" rows={demand.sectors} />
        </div>
      )}

      {activeTab === "audit" &&
        (audit.length === 0 ? (
          <Empty text="No audit events yet." />
        ) : (
          audit.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-border bg-white p-3 text-xs  "
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="font-semibold text-ink ">
                  {row.action}
                </p>
                <p className="text-xs text-muted">
                  {new Date(row.createdAt).toLocaleString("en-GB")}
                </p>
              </div>
              <p className="text-muted">
                {row.actor} / {row.entityType}
                {row.entityId ? ` / ${row.entityId}` : ""}
              </p>
              {row.metadata && (
                <p className="mt-1 break-all rounded bg-surface-muted p-1.5 font-mono text-xs text-muted ">
                  {row.metadata}
                </p>
              )}
            </div>
          ))
        ))}

      {activeTab === "team" && (
        <div className="space-y-3">
          {inviteUrl && (
            <div className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm text-brand-700">
              <p className="font-semibold">Share this invitation link once</p>
              <p className="mt-1 break-all font-mono text-xs">
                {typeof window !== "undefined"
                  ? `${window.location.origin}${inviteUrl}`
                  : inviteUrl}
              </p>
              <button
                type="button"
                onClick={() => setInviteUrl(null)}
                className="mt-2 inline-flex min-h-11 items-center text-xs font-semibold underline"
              >
                Hide
              </button>
            </div>
          )}
          {generatedPassword && (
            <div className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm text-brand-700   ">
              <p className="font-semibold">Share this password once</p>
              <p className="mt-1 break-all font-mono text-xs">
                {generatedPassword}
              </p>
              <button
                type="button"
                onClick={() => setGeneratedPassword(null)}
                className="mt-2 inline-flex min-h-11 items-center text-xs font-semibold underline"
              >
                Hide
              </button>
            </div>
          )}

          <form
            onSubmit={createStaff}
            className="space-y-2 rounded-xl border border-border bg-white p-3  "
          >
            <p className="text-sm font-semibold text-ink ">
              Add staff member
            </p>
            <input name="name" placeholder="Full name" required className={field} />
            <input
              name="identifier"
              placeholder="Phone or email"
              required
              className={field}
            />
            <select name="role" defaultValue="moderator" className={field}>
              {ROLE_OPTIONS.filter((role) => role.value !== "superadmin").map(
                (role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ),
              )}
            </select>
            <select name="adminLevel" defaultValue="national" className={field}>
              <option value="national">National scope</option>
              <option value="province">Province administrator</option>
              <option value="district">District administrator</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                name="provinceCode"
                inputMode="numeric"
                placeholder="Province code"
                className={field}
              />
              <input
                name="districtCode"
                inputMode="numeric"
                placeholder="District code"
                className={field}
              />
            </div>
            <p className="text-xs text-muted">
              An invitation link is generated and shown once. Province/district
              scopes require the official numeric codes. Only a SuperAdmin can
              create administrators.
            </p>
            <button
              type="submit"
              disabled={busy === "staff-create"}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-500 px-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {busy === "staff-create" ? "Creating..." : "Create staff login"}
            </button>
          </form>

          <div className="space-y-2">
            {staff.length === 0 ? (
              <Empty text="No staff accounts yet. The owner can create them here." />
            ) : (
              staff.map((memberRow) => (
                <form
                  key={memberRow.id}
                  onSubmit={(event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    void staffAct(`staff-save-${memberRow.id}`, {
                      type: "staff_update",
                      staffId: memberRow.id,
                      role: form.get("role"),
                      isActive: form.get("isActive") === "on",
                    });
                  }}
                  className="space-y-2 rounded-xl border border-border bg-white p-3  "
                >
                  <div>
                    <p className="text-sm font-semibold text-ink ">
                      {memberRow.name}
                    </p>
                    <p className="text-xs text-muted">
                      {memberRow.identifier} -{" "}
                      {memberRow.lastLoginAt
                        ? `last login ${new Date(memberRow.lastLoginAt).toLocaleString("en-GB")}`
                        : "never signed in"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      name="role"
                      defaultValue={memberRow.role}
                      className="min-h-11 rounded-lg border border-border-strong px-2 text-xs  "
                    >
                      {ROLE_OPTIONS.map((role) => (
                        <option key={role.value} value={role.value}>
                          {role.label}
                        </option>
                      ))}
                    </select>
                    <label className="inline-flex min-h-11 items-center gap-1 text-xs text-secondary ">
                      <input
                        type="checkbox"
                        name="isActive"
                        defaultChecked={memberRow.isActive}
                      />
                      Active
                    </label>
                    <button
                      type="submit"
                      disabled={busy === `staff-save-${memberRow.id}`}
                      className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-2 text-xs font-semibold "
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (
                          !window.confirm(
                            `Reset the password for ${memberRow.name}? Their current password will stop working.`,
                          )
                        ) {
                          return;
                        }
                        const data = await staffAct(
                          `staff-reset-${memberRow.id}`,
                          { type: "staff_reset", staffId: memberRow.id },
                        );
                        if (data?.password) {
                          setGeneratedPassword(String(data.password));
                        }
                      }}
                      disabled={busy === `staff-reset-${memberRow.id}`}
                      className="inline-flex min-h-11 items-center rounded-lg border border-amber-300 px-2 text-xs font-semibold text-amber-700  "
                    >
                      Reset password
                    </button>
                  </div>
                </form>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "security" && (
        <div className="space-y-3">
        <div className="space-y-2 rounded-xl border border-border bg-white p-3">
          <p className="text-sm font-semibold text-ink">Two-factor authentication</p>
          <p className="text-xs text-muted">
            SuperAdmin accounts must use an authenticator app. Start setup, scan
            the URI in your authenticator, then confirm the 6-digit code.
          </p>
          <button
            type="button"
            onClick={async () => {
              const data = await staffAct("mfa-begin", { type: "mfa_begin" });
              if (data?.secret && data?.otpauthUrl) {
                setMfaSetup({
                  secret: String(data.secret),
                  otpauthUrl: String(data.otpauthUrl),
                });
              }
            }}
            disabled={busy === "mfa-begin"}
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-xs font-semibold"
          >
            {busy === "mfa-begin" ? "Preparing…" : "Start MFA setup"}
          </button>
          {mfaSetup && (
            <div className="space-y-2 rounded-lg bg-surface-muted p-2 text-xs">
              <p className="break-all font-mono">{mfaSetup.otpauthUrl}</p>
              <p className="break-all text-muted">Secret: {mfaSetup.secret}</p>
              <form
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const data = await staffAct("mfa-enable", {
                    type: "mfa_enable",
                    code: form.get("mfaCode"),
                  });
                  if (data) {
                    setMfaSetup(null);
                    setNotice("Two-factor authentication enabled.");
                  }
                }}
                className="flex gap-2"
              >
                <input
                  name="mfaCode"
                  inputMode="numeric"
                  placeholder="6-digit code"
                  className={field}
                />
                <button
                  type="submit"
                  disabled={busy === "mfa-enable"}
                  className="min-h-11 rounded-lg bg-brand-500 px-3 text-xs font-semibold text-white"
                >
                  Confirm
                </button>
              </form>
            </div>
          )}
        </div>
        <form
          onSubmit={changePassword}
          className="space-y-2 rounded-xl border border-border bg-white p-3  "
        >
          <p className="text-sm font-semibold text-ink ">
            Change my password
          </p>
          <p className="text-xs text-muted">
            Use at least 10 characters. The owner password is managed by the
            deployment environment.
          </p>
          <input
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            placeholder="Current password"
            required
            className={field}
          />
          <input
            name="newPassword"
            type="password"
            autoComplete="new-password"
            placeholder="New password"
            minLength={10}
            required
            className={field}
          />
          <button
            type="submit"
            disabled={busy === "password-change"}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-500 px-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {busy === "password-change" ? "Saving..." : "Update password"}
          </button>
        </form>
        </div>
      )}
    </div>
  );
}

function DemandTable({ title, rows }: { title: string; rows: DemandRow[] }) {
  return (
    <section className="rounded-xl border border-border bg-white p-3  ">
      <h2 className="text-sm font-semibold text-ink ">
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-xs text-muted">
          No search events yet. Data appears as seekers search.
        </p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="text-muted">
              <tr>
                <th className="py-1 font-semibold">Area</th>
                <th className="py-1 font-semibold">Searches</th>
                <th className="py-1 font-semibold">Zero results</th>
                <th className="py-1 font-semibold">Avg results</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border ">
              {rows.map((row) => (
                <tr key={row.name}>
                  <td className="py-1.5 font-medium">{row.name}</td>
                  <td className="py-1.5">{row.searches}</td>
                  <td className="py-1.5">{row.zeroResults}</td>
                  <td className="py-1.5">{row.avgResults}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function RejectControl({
  busy,
  onReject,
}: {
  busy: boolean;
  onReject: (note: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center rounded-lg border border-red-300 px-3 text-xs font-semibold text-red-600 hover:bg-red-50  "
      >
        Request correction
      </button>
    );
  }

  return (
    <div className="w-full space-y-1.5 rounded-lg border border-amber-300 bg-amber-50 p-2  ">
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Explain what the landlord must correct"
        rows={2}
        maxLength={400}
        className="min-h-11 w-full rounded-md border border-amber-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-amber-500  "
      />
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => onReject(note.trim())}
          disabled={busy || note.trim().length < 3}
          className="inline-flex min-h-11 items-center rounded-md bg-amber-700 px-2.5 text-xs font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Saving..." : "Send correction request"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex min-h-11 items-center rounded-md border border-amber-300 px-2.5 text-xs font-semibold text-amber-800  "
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-border-strong p-6 text-center text-sm text-muted ">
      {text}
    </p>
  );
}

function ActionBtn({
  label,
  onClick,
  busy,
}: {
  label: string;
  onClick: () => void;
  busy: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-xs font-semibold text-secondary hover:bg-surface-muted disabled:opacity-60  "
    >
      {busy ? "Working..." : label}
    </button>
  );
}
