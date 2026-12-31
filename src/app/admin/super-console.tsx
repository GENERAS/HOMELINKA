"use client";

import { AccommodationBadge } from "@/components/accommodation-badge";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import type {
  AdminData,
  DemandRow,
  InvestigationRow,
  ListingRow,
  ReportRow,
  StaffRow,
  SupportRow,
  UserRow,
} from "./types";

type ModuleKey =
  | "overview"
  | "users"
  | "landlords"
  | "properties"
  | "moderation"
  | "verification"
  | "complaints"
  | "fraud"
  | "support"
  | "staff"
  | "roles"
  | "geography"
  | "finance"
  | "analytics"
  | "notifications"
  | "settings"
  | "pricing"
  | "health"
  | "audit"
  | "security";

type RequestFn = (
  type: string,
  payload: Record<string, unknown>,
  key?: string,
) => Promise<Record<string, unknown> | null>;

const NAV: { group: string; items: { key: ModuleKey; label: string }[] }[] = [
  {
    group: "Overview",
    items: [{ key: "overview", label: "Overview" }],
  },
  {
    group: "Marketplace",
    items: [
      { key: "users", label: "Users" },
      { key: "landlords", label: "Landlords" },
      { key: "properties", label: "Properties" },
      { key: "moderation", label: "Moderation" },
      { key: "verification", label: "Verification" },
    ],
  },
  {
    group: "Operations",
    items: [
      { key: "complaints", label: "Support & complaints" },
      { key: "support", label: "Support center" },
      { key: "staff", label: "Staff" },
      { key: "roles", label: "Roles & permissions" },
      { key: "geography", label: "Geography" },
    ],
  },
  {
    group: "Finance",
    items: [{ key: "finance", label: "Transactions & refunds" }],
  },
  {
    group: "Intelligence",
    items: [
      { key: "analytics", label: "Analytics" },
      { key: "fraud", label: "Fraud & investigations" },
      { key: "audit", label: "Audit logs" },
    ],
  },
  {
    group: "System",
    items: [
      { key: "notifications", label: "Notifications" },
      { key: "settings", label: "Settings" },
      { key: "pricing", label: "Pricing & catalog" },
      { key: "health", label: "System health" },
      { key: "security", label: "My security" },
    ],
  },
];

type IconName =
  | "overview"
  | "users"
  | "building"
  | "home"
  | "shield"
  | "badge"
  | "flag"
  | "alert"
  | "help"
  | "team"
  | "key"
  | "map"
  | "wallet"
  | "chart"
  | "bell"
  | "sliders"
  | "pulse"
  | "clipboard"
  | "lock"
  | "search"
  | "menu"
  | "close"
  | "logout"
  | "collapse"
  | "expand"
  | "chevron";

const MODULE_ICON: Record<ModuleKey, IconName> = {
  overview: "overview",
  users: "users",
  landlords: "building",
  properties: "home",
  moderation: "shield",
  verification: "badge",
  complaints: "flag",
  fraud: "alert",
  support: "help",
  staff: "team",
  roles: "key",
  geography: "map",
  finance: "wallet",
  analytics: "chart",
  notifications: "bell",
  settings: "sliders",
  pricing: "sliders",
  health: "pulse",
  audit: "clipboard",
  security: "lock",
};

const ICON_PATHS: Record<IconName, React.ReactNode> = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6" />
      <path d="M17.5 14.2a5 5 0 0 1 3 4.8" />
    </>
  ),
  building: (
    <>
      <rect x="4" y="3" width="12" height="18" rx="1.5" />
      <path d="M16 9h3.5a.5.5 0 0 1 .5.5V21" />
      <path d="M8 7h4M8 11h4M8 15h4" />
    </>
  ),
  home: (
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v10h12V10" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v6c0 4.2-3 7.6-7 9-4-1.4-7-4.8-7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  badge: (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M9 14.5L8 21l4-2 4 2-1-6.5" />
      <path d="M9.5 9l1.7 1.7L14.5 7.5" />
    </>
  ),
  flag: (
    <>
      <path d="M5 21V4" />
      <path d="M5 5h9l-1.5 3L14 11H5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3l9 16H3z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" />
      <path d="M12 17h.01" />
    </>
  ),
  team: (
    <>
      <circle cx="8" cy="8" r="2.6" />
      <circle cx="16.5" cy="9" r="2.2" />
      <path d="M3.5 19a4.5 4.5 0 0 1 9 0" />
      <path d="M13.5 19a4 4 0 0 1 7 0" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="8" r="4" />
      <path d="M11 11l9 9" />
      <path d="M16 16l2-2 2 2" />
    </>
  ),
  map: (
    <>
      <path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 9h18" />
      <path d="M16 14h2" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V4" />
      <path d="M4 20h16" />
      <rect x="7" y="12" width="3" height="5" />
      <rect x="12" y="8" width="3" height="9" />
      <rect x="17" y="5" width="3" height="12" />
    </>
  ),
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 6h10M18 6h2" />
      <path d="M4 12h4M12 12h8" />
      <path d="M4 18h10M18 18h2" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="16" cy="18" r="2" />
    </>
  ),
  pulse: (
    <>
      <path d="M3 12h4l2.5-7 4 14 2.5-7h5" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="5" width="14" height="16" rx="2" />
      <path d="M9 5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
      <path d="M9 11h6M9 15h6" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      <path d="M12 15v2" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  menu: (
    <>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12M18 6L6 18" />
    </>
  ),
  logout: (
    <>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M10 8l-4 4 4 4" />
      <path d="M6 12h9" />
    </>
  ),
  collapse: (
    <>
      <path d="M15 6l-6 6 6 6" />
    </>
  ),
  expand: (
    <>
      <path d="M9 6l6 6-6 6" />
    </>
  ),
  chevron: (
    <>
      <path d="M9 6l6 6-6 6" />
    </>
  ),
};

function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

const fieldClass =
  "min-h-10 rounded-lg border border-[#DDE4E0] bg-white px-2.5 text-xs outline-none focus:border-[#087E73]";
const primaryButton =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#06685F] disabled:opacity-50";
const secondaryButton =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-[#DDE4E0] bg-white px-3 text-xs font-bold text-[#26332F] hover:bg-[#F7F8F7] disabled:opacity-50";
const dangerButton =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50";

function formatRwf(value: number): string {
  return `${value.toLocaleString("en-US")} RWF`;
}

function formatDate(value: string | null): string {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatDay(value: string | null): string {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusTone(status: string): string {
  const value = status.toLowerCase();
  if (
    ["active", "available", "approved", "completed", "resolved", "closed"].includes(
      value,
    )
  ) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (
    [
      "pending",
      "submitted",
      "open",
      "waiting",
      "invited",
      "draft",
      "info_requested",
    ].includes(value)
  ) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  if (
    [
      "failed",
      "rejected",
      "suspended",
      "blocked",
      "critical",
      "restricted",
      "revoked",
    ].includes(value)
  ) {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (
    [
      "under_review",
      "investigating",
      "in_progress",
      "monitoring",
      "requires_correction",
    ].includes(value)
  ) {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function moduleAllowed(key: ModuleKey, can: (permission: string) => boolean) {
  if (key === "users" || key === "landlords") return can("users.view");
  if (["properties", "moderation", "complaints"].includes(key))
    return can("properties.view");
  if (key === "verification") return can("verification.view");
  if (key === "fraud") return can("users.view") || can("audit.view");
  if (key === "support") return can("support.view");
  if (key === "staff") return can("staff.view");
  if (key === "roles") return can("roles.view");
  if (key === "geography")
    return can("locations.manage") || can("settings.view");
  if (key === "finance") return can("payments.view") || can("refunds.view");
  if (key === "analytics") return can("analytics.view");
  if (key === "notifications")
    return can("settings.view") || can("support.view");
  if (key === "settings") return can("settings.view");
  if (key === "pricing") return can("settings.view");
  if (key === "health") return can("settings.view") || can("audit.view");
  if (key === "audit") return can("audit.view");
  return true;
}

export function SuperConsole(data: AdminData) {
  const router = useRouter();
  const [module, setModule] = useState<ModuleKey>("overview");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [globalQuery, setGlobalQuery] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [generatedInvite, setGeneratedInvite] = useState<{
    url: string;
    identifier: string;
  } | null>(null);
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(
    null,
  );
  const [mfaSetup, setMfaSetup] = useState<{
    secret: string;
    otpauthUrl: string;
  } | null>(null);

  const can = useMemo(
    () => (permission: string) => data.permissions.includes(permission),
    [data.permissions],
  );
  const visibleNav = useMemo(
    () =>
      NAV.map((group) => ({
        ...group,
        items: group.items.filter((item) => moduleAllowed(item.key, can)),
      })).filter((group) => group.items.length > 0),
    [can],
  );

  const globalResults = useMemo(() => {
    const query = globalQuery.trim().toLowerCase();
    if (query.length < 2) return [];
    const results: { module: ModuleKey; label: string; meta: string }[] = [];
    for (const row of data.users) {
      if (
        `${row.fullName ?? ""} ${row.phoneNumber} ${row.email ?? ""}`
          .toLowerCase()
          .includes(query)
      ) {
        results.push({
          module: "users",
          label: row.fullName ?? row.phoneNumber,
          meta: `User / ${row.phoneNumber}`,
        });
      }
    }
    for (const row of data.landlords) {
      if (
        `${row.name} ${row.ownerName ?? ""} ${row.ownerPhone}`
          .toLowerCase()
          .includes(query)
      ) {
        results.push({
          module: "landlords",
          label: row.name,
          meta: `Landlord / ${row.ownerPhone}`,
        });
      }
    }
    for (const row of data.listings) {
      if (
        `${row.title} ${row.neighborhood} ${row.landlordPhone}`
          .toLowerCase()
          .includes(query)
      ) {
        results.push({
          module: "properties",
          label: row.title,
          meta: `Property / ${row.neighborhood}`,
        });
      }
    }
    for (const row of data.support) {
      if (
        `${row.ticketNumber} ${row.subject} ${row.requesterPhone}`
          .toLowerCase()
          .includes(query)
      ) {
        results.push({
          module: "support",
          label: row.subject,
          meta: `Ticket ${row.ticketNumber}`,
        });
      }
    }
    for (const row of data.investigations) {
      if (`${row.caseNumber} ${row.summary}`.toLowerCase().includes(query)) {
        results.push({
          module: "fraud",
          label: row.caseNumber,
          meta: row.summary.slice(0, 90),
        });
      }
    }
    return results.slice(0, 8);
  }, [data, globalQuery]);

  async function request(
    type: string,
    payload: Record<string, unknown>,
    key = type,
  ): Promise<Record<string, unknown> | null> {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, ...payload }),
      });
      const body = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok) {
        setError(String(body.error ?? "Action failed."));
        return null;
      }
      router.refresh();
      setNotice("Saved.");
      return body;
    } catch {
      setError("Network error.");
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  function openModule(next: ModuleKey) {
    setModule(next);
    setFilter("");
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const moduleGroup =
    NAV.find((group) => group.items.some((item) => item.key === module))
      ?.group ?? "Overview";
  const unreadCount = data.notifications.filter((item) => !item.readAt).length;
  const canOpenNotifications = moduleAllowed("notifications", can);
  const initials =
    data.member.name
      .split(" ")
      .map((part) => part.trim()[0] ?? "")
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "A";

  return (
    <div className="min-h-screen bg-[#F7F8F7]">
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-[#12211D]/40 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#E5EAE7] bg-white transition-[width,transform] duration-200 md:translate-x-0 " +
          (mobileNavOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full") +
          (sidebarCollapsed ? " md:w-[76px]" : " md:w-64")
        }
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-[#EEF2EF] px-4">
          <span
            className={
              "grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#087E73] text-xs font-black text-white " +
              (sidebarCollapsed ? "hidden md:grid" : "hidden")
            }
          >
            HL
          </span>
          <div
            className={
              "min-w-0 " + (sidebarCollapsed ? "md:hidden" : "")
            }
          >
            <Image
              src="/homelinka-logo.png"
              alt="HomeLinka"
              width={465}
              height={112}
              priority
              className="h-7 w-auto"
            />
            <p className="truncate text-xs font-semibold uppercase tracking-[0.16em] text-[#9AA5A0]">
              Admin console
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-[#78847F] hover:bg-[#F4F7F5] md:hidden"
            aria-label="Close navigation"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
          {visibleNav.map((group) => (
            <div key={group.group}>
              <p
                className={
                  "mb-1 px-2 text-xs font-bold uppercase tracking-[0.16em] text-[#9AA5A0] " +
                  (sidebarCollapsed ? "md:hidden" : "")
                }
              >
                {group.group}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = module === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => openModule(item.key)}
                      title={sidebarCollapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={
                        "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-semibold transition " +
                        (active
                          ? "bg-[#E7F4F1] text-[#087E73]"
                          : "text-[#5C6964] hover:bg-[#F4F7F5] hover:text-[#26332F]") +
                        (sidebarCollapsed ? " md:justify-center md:px-0" : "")
                      }
                    >
                      <Icon
                        name={MODULE_ICON[item.key]}
                        className={
                          "h-[18px] w-[18px] shrink-0 " +
                          (active ? "text-[#087E73]" : "text-[#8A958F]")
                        }
                      />
                      <span
                        className={
                          "truncate " + (sidebarCollapsed ? "md:hidden" : "")
                        }
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-[#EEF2EF] p-2.5">
          <div
            className={
              "rounded-xl bg-[#F7F8F7] p-2.5 " +
              (sidebarCollapsed ? "md:p-1.5" : "")
            }
          >
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#087E73] text-xs font-black text-white">
                {initials}
              </span>
              <div
                className={
                  "min-w-0 " + (sidebarCollapsed ? "md:hidden" : "")
                }
              >
                <p className="truncate text-xs font-bold text-[#26332F]">
                  {data.member.name}
                </p>
                <p className="truncate text-xs text-[#78847F]">
                  {data.member.label}
                </p>
              </div>
            </div>
            <div
              className={
                "mt-2 flex items-center gap-1.5 " +
                (sidebarCollapsed ? "md:hidden" : "")
              }
            >
              <span
                className={
                  "rounded-full border px-1.5 py-0.5 text-xs font-bold uppercase " +
                  statusTone(data.member.mfaEnabled ? "active" : "pending")
                }
              >
                {data.member.mfaEnabled ? "MFA on" : "MFA off"}
              </span>
              {data.member.isBootstrap && (
                <span className="rounded-full border border-[#E5EAE7] bg-white px-1.5 py-0.5 text-xs font-bold uppercase text-[#78847F]">
                  Owner
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              title="Log out"
              className="mt-2 flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#E5EAE7] bg-white text-xs font-bold text-[#5C6964] hover:bg-[#F7F8F7]"
            >
              <Icon name="logout" className="h-4 w-4" />
              <span className={sidebarCollapsed ? "md:hidden" : ""}>
                Log out
              </span>
            </button>
          </div>
        </div>
      </aside>

      <div
        className={
          "min-h-screen transition-[padding] duration-200 " +
          (sidebarCollapsed ? "md:pl-[76px]" : "md:pl-64")
        }
      >
        <header className="sticky top-0 z-30 border-b border-[#E5EAE7] bg-white/85 backdrop-blur">
          <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#E5EAE7] text-[#5C6964] hover:bg-[#F7F8F7] md:hidden"
              aria-label="Open navigation"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((value) => !value)}
              className="hidden h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#E5EAE7] text-[#5C6964] hover:bg-[#F7F8F7] md:grid"
              aria-label={
                sidebarCollapsed
                  ? "Expand navigation"
                  : "Collapse navigation"
              }
            >
              <Icon
                name={sidebarCollapsed ? "expand" : "collapse"}
                className="h-5 w-5"
              />
            </button>

            <div className="hidden min-w-0 items-center gap-1.5 text-xs text-[#9AA5A0] lg:flex">
              <span className="font-semibold">Admin</span>
              <Icon name="chevron" className="h-3.5 w-3.5" />
              <span className="truncate font-semibold text-[#5C6964]">
                {moduleGroup}
              </span>
            </div>

            <div className="relative ml-auto w-full max-w-md">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA5A0]">
                <Icon name="search" className="h-4 w-4" />
              </span>
              <input
                value={globalQuery}
                onChange={(event) => setGlobalQuery(event.target.value)}
                placeholder="Search users, listings, tickets, cases..."
                className="min-h-10 w-full rounded-lg border border-[#E5EAE7] bg-[#F7F8F7] pl-9 pr-3 text-sm outline-none focus:border-[#087E73] focus:bg-white"
              />
              {globalResults.length > 0 && (
                <div className="absolute left-0 right-0 top-12 z-40 overflow-hidden rounded-xl border border-[#E5EAE7] bg-white shadow-[0_8px_24px_rgba(38,51,47,0.12)]">
                  {globalResults.map((result, index) => (
                    <button
                      key={`${result.module}-${result.label}-${index}`}
                      type="button"
                      onClick={() => {
                        openModule(result.module);
                        setGlobalQuery("");
                      }}
                      className="flex w-full items-start justify-between gap-3 border-b border-[#F1F4F2] px-3 py-2 text-left last:border-0 hover:bg-[#F7F8F7]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold text-[#26332F]">
                          {result.label}
                        </span>
                        <span className="block truncate text-xs text-[#78847F]">
                          {result.meta}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-[#EEF2EF] px-2 py-0.5 text-xs font-bold uppercase text-[#5C6964]">
                        {result.module}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {canOpenNotifications && (
              <button
                type="button"
                onClick={() => openModule("notifications")}
                className="relative grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#E5EAE7] text-[#5C6964] hover:bg-[#F7F8F7]"
                aria-label="Notifications"
              >
                <Icon name="bell" className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#F06B56] px-1 text-xs font-black text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
            )}

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setAccountOpen((value) => !value)}
                className="flex items-center gap-2 rounded-lg border border-[#E5EAE7] p-1 pr-2 hover:bg-[#F7F8F7]"
                aria-label="Account menu"
                aria-expanded={accountOpen}
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#087E73] text-xs font-black text-white">
                  {initials}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[9rem] truncate text-xs font-bold text-[#26332F]">
                    {data.member.name}
                  </span>
                  <span className="block max-w-[9rem] truncate text-xs text-[#78847F]">
                    {data.member.adminLevel}
                  </span>
                </span>
              </button>
              {accountOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close account menu"
                    onClick={() => setAccountOpen(false)}
                    className="fixed inset-0 z-30"
                  />
                  <div className="absolute right-0 top-12 z-40 w-60 rounded-xl border border-[#E5EAE7] bg-white p-2 shadow-[0_8px_24px_rgba(38,51,47,0.12)]">
                    <div className="rounded-lg bg-[#F7F8F7] px-3 py-2">
                      <p className="truncate text-xs font-bold text-[#26332F]">
                        {data.member.name}
                      </p>
                      <p className="truncate text-xs text-[#78847F]">
                        {data.member.label} / {data.member.adminLevel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        openModule("security");
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#5C6964] hover:bg-[#F4F7F5]"
                    >
                      <Icon name="lock" className="h-4 w-4" />
                      My security
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        void logout();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#B42318] hover:bg-[#FDEcec]"
                    >
                      <Icon name="logout" className="h-4 w-4" />
                      Log out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 sm:py-6">
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
              {notice}
            </div>
          )}

          {module === "overview" && (
            <Overview data={data} can={can} openModule={openModule} />
          )}
          {module === "users" && (
            <UsersModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} />
          )}
          {module === "landlords" && (
            <LandlordsModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} />
          )}
          {module === "properties" && (
            <PropertiesModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} can={can} />
          )}
          {module === "moderation" && (
            <ModerationModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} />
          )}
          {module === "verification" && (
            <VerificationModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} />
          )}
          {module === "complaints" && (
            <ComplaintsModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} can={can} />
          )}
          {module === "fraud" && (
            <FraudModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} />
          )}
          {module === "support" && (
            <SupportModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} />
          )}
          {module === "staff" && (
            <StaffModule
              data={data}
              filter={filter}
              setFilter={setFilter}
              busy={busy}
              request={request}
              generatedInvite={generatedInvite}
              setGeneratedInvite={setGeneratedInvite}
              generatedPassword={generatedPassword}
              setGeneratedPassword={setGeneratedPassword}
            />
          )}
          {module === "roles" && (
            <RolesModule data={data} busy={busy} request={request} />
          )}
          {module === "geography" && (
            <GeographyModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} />
          )}
          {module === "finance" && (
            <FinanceModule data={data} filter={filter} setFilter={setFilter} busy={busy} request={request} />
          )}
          {module === "analytics" && <AnalyticsModule data={data} />}
          {module === "notifications" && (
            <NotificationsModule data={data} busy={busy} request={request} />
          )}
          {module === "settings" && (
            <SettingsModule data={data} busy={busy} request={request} />
          )}
          {module === "pricing" && (
            <PricingModule data={data} busy={busy} request={request} can={can} />
          )}
          {module === "health" && (
            <HealthModule data={data} busy={busy} request={request} />
          )}
          {module === "audit" && (
            <AuditModule data={data} filter={filter} setFilter={setFilter} />
          )}
          {module === "security" && (
            <SecurityModule
              data={data}
              busy={busy}
              request={request}
              mfaSetup={mfaSetup}
              setMfaSetup={setMfaSetup}
              setNotice={setNotice}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function Board({
  eyebrow,
  title,
  action,
  children,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={
        "flex flex-col rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)] " +
        className
      }
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] px-4 py-3">
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
              {eyebrow}
            </p>
          )}
          <h3 className="truncate text-sm font-black text-[#26332F]">{title}</h3>
        </div>
        {action}
      </div>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

function Overview({
  data,
  can,
  openModule,
}: {
  data: AdminData;
  can: (permission: string) => boolean;
  openModule: (module: ModuleKey) => void;
}) {
  const k = data.kpis;
  const reference = new Date(data.generatedAt).getTime();
  const weekAgo = reference - 7 * 24 * 60 * 60 * 1000;
  const withinWeek = (value: string) => new Date(value).getTime() >= weekAgo;

  const newUsers = data.users.filter((row) => withinWeek(row.createdAt)).length;
  const newLandlords = data.landlords.filter((row) =>
    withinWeek(row.createdAt),
  ).length;

  const completedWeek = data.payments.filter(
    (row) => row.status === "completed" && withinWeek(row.createdAt),
  );
  const revenueWeek = completedWeek.reduce((sum, row) => sum + row.amountRwf, 0);

  const pendingListings = data.listings.filter(
    (row) => row.status === "pending",
  );
  const flaggedListings = data.listings.filter((row) => row.flagged).length;
  const expiringSoon = data.listings.filter((row) => {
    if (!row.expiresAt) return false;
    const diff = new Date(row.expiresAt).getTime() - reference;
    return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
  }).length;

  const stats = [
    {
      label: "Marketplace users",
      value: k.users.toLocaleString("en-US"),
      hint: `${newUsers} joined in the last 7 days`,
      module: "users" as ModuleKey,
      permission: "users.view",
    },
    {
      label: "Landlord organizations",
      value: k.landlords.toLocaleString("en-US"),
      hint: `${newLandlords} new in the last 7 days`,
      module: "landlords" as ModuleKey,
      permission: "users.view",
    },
    {
      label: "Live properties",
      value: k.activeListings.toLocaleString("en-US"),
      hint: `${k.pendingListings} awaiting review`,
      module: "properties" as ModuleKey,
      permission: "properties.view",
    },
    {
      label: "Revenue today",
      value: formatRwf(k.revenueToday),
      hint: `${formatRwf(revenueWeek)} over 7 days`,
      module: "finance" as ModuleKey,
      permission: "payments.view",
    },
  ].filter((item) => can(item.permission));

  const attention = [
    {
      label: "Open investigations",
      detail: "Fraud and trust cases awaiting action",
      value: k.openInvestigations,
      module: "fraud" as ModuleKey,
      permission: "users.view",
      weight: 4,
    },
    {
      label: "Open complaints",
      detail: "Reports raised by seekers",
      value: k.openReports,
      module: "complaints" as ModuleKey,
      permission: "properties.view",
      weight: 4,
    },
    {
      label: "Pending refunds",
      detail: "Refunds waiting on a decision",
      value: k.pendingRefunds,
      module: "finance" as ModuleKey,
      permission: "refunds.view",
      weight: 3,
    },
    {
      label: "Failed payments",
      detail: "Unlock payments that did not settle",
      value: k.failedPayments,
      module: "finance" as ModuleKey,
      permission: "payments.view",
      weight: 3,
    },
    {
      label: "Open incidents",
      detail: "System incidents under response",
      value: k.openIncidents,
      module: "health" as ModuleKey,
      permission: "settings.view",
      weight: 3,
    },
    {
      label: "Verification queue",
      detail: "Identity and property cases to clear",
      value: k.pendingVerification,
      module: "verification" as ModuleKey,
      permission: "verification.view",
      weight: 2,
    },
    {
      label: "Pending submissions",
      detail: "Listings awaiting moderation",
      value: k.pendingListings,
      module: "moderation" as ModuleKey,
      permission: "properties.view",
      weight: 2,
    },
    {
      label: "Open support tickets",
      detail: "Tickets within or past SLA",
      value: k.openTickets,
      module: "support" as ModuleKey,
      permission: "support.view",
      weight: 2,
    },
  ]
    .filter((item) => can(item.permission) && item.value > 0)
    .sort((a, b) => b.weight - a.weight || b.value - a.value);

  const attentionTotal = attention.reduce((sum, item) => sum + item.value, 0);
  const showFinance =
    can("payments.view") || can("refunds.view");
  const showProperties = can("properties.view");
  const showGrowth = can("properties.view") && data.demand.districts.length > 0;
  const showActivity = can("audit.view");

  const demand = data.demand.districts.slice(0, 5);
  const demandMax = Math.max(...demand.map((row) => row.searches), 1);
  const demandSearches = demand.reduce((sum, row) => sum + row.searches, 0);
  const demandZero = demand.reduce((sum, row) => sum + row.zeroResults, 0);
  const zeroRate =
    demandSearches > 0 ? Math.round((demandZero / demandSearches) * 100) : 0;

  const oldestPending = [...pendingListings]
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    )
    .slice(0, 4);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[#E5EAE7] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#087E73]">
            Overview
          </p>
          <h1 className="mt-1 text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
            Marketplace overview
          </h1>
          <p className="mt-0.5 text-xs text-[#78847F]">
            National view of demand, supply and money across HomeLinka.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can("properties.view") && (
            <button
              type="button"
              onClick={() => openModule("moderation")}
              className={primaryButton}
            >
              Review queue
              {k.pendingListings > 0 && (
                <span className="ml-2 rounded-full bg-white/20 px-1.5 py-0.5 text-xs font-black">
                  {k.pendingListings}
                </span>
              )}
            </button>
          )}
          {can("support.view") && (
            <button
              type="button"
              onClick={() => openModule("support")}
              className={secondaryButton}
            >
              Support center
            </button>
          )}
        </div>
      </div>

      {stats.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => openModule(item.module)}
              className="rounded-xl border border-[#E5EAE7] bg-white p-4 text-left shadow-[0_1px_2px_rgba(38,51,47,0.04)] transition hover:border-[#B9D9D2] hover:shadow-sm"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-[#78847F]">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-black tracking-tight text-[#26332F]">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-[#9AA5A0]">{item.hint}</p>
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className={showFinance ? "md:col-span-2" : "md:col-span-3"}>
          <Board
            eyebrow="Action needed"
            title="Attention required"
            action={
              attention.length > 0 ? (
                <span className="shrink-0 rounded-full bg-[#FFF1E7] px-2 py-0.5 text-xs font-black text-[#C45542]">
                  {attentionTotal} items
                </span>
              ) : undefined
            }
          >
            {attention.length === 0 ? (
              <Empty text="All operational queues are clear. Nothing needs attention right now." />
            ) : (
              <>
                <p className="mb-1 text-xs text-[#78847F]">
                  {attentionTotal} items across {attention.length} queues,
                  highest priority first.
                </p>
                <div className="divide-y divide-[#F1F4F2]">
                  {attention.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => openModule(item.module)}
                      className="group flex w-full items-center gap-3 py-2.5 text-left"
                    >
                      <span
                        className={
                          "h-2 w-2 shrink-0 rounded-full " +
                          (item.weight >= 3
                            ? "bg-[#F06B56]"
                            : item.weight === 2
                              ? "bg-[#D98A00]"
                              : "bg-[#2563A6]")
                        }
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-[#26332F]">
                          {item.label}
                        </span>
                        <span className="block truncate text-xs text-[#78847F]">
                          {item.detail}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-md bg-[#FFF1E7] px-2 py-0.5 text-xs font-black text-[#C45542]">
                        {item.value}
                      </span>
                      <Icon
                        name="chevron"
                        className="h-4 w-4 shrink-0 text-[#C3CCC7] transition group-hover:text-[#087E73]"
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </Board>
        </div>

        {showFinance && (
          <Board eyebrow="Money" title="Financial overview">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[#F1F4F2] p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#78847F]">
                  Revenue today
                </p>
                <p className="mt-1 text-sm font-black text-[#26332F]">
                  {formatRwf(k.revenueToday)}
                </p>
              </div>
              <div className="rounded-lg border border-[#F1F4F2] p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#78847F]">
                  Revenue 7d
                </p>
                <p className="mt-1 text-sm font-black text-[#26332F]">
                  {formatRwf(revenueWeek)}
                </p>
              </div>
              <div className="rounded-lg border border-[#F1F4F2] p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#78847F]">
                  Pending refunds
                </p>
                <p className="mt-1 text-sm font-black text-[#26332F]">
                  {k.pendingRefunds}
                </p>
              </div>
              <div className="rounded-lg border border-[#F1F4F2] p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#78847F]">
                  Failed payments
                </p>
                <p className="mt-1 text-sm font-black text-[#26332F]">
                  {k.failedPayments}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#9AA5A0]">
              {completedWeek.length} completed payments in the last 7 days.
            </p>
            <button
              type="button"
              onClick={() => openModule("finance")}
              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#087E73] hover:underline"
            >
              Open finance
              <Icon name="chevron" className="h-3.5 w-3.5" />
            </button>
          </Board>
        )}
      </div>

      {(showProperties || showGrowth) && (
        <div className="grid gap-4 md:grid-cols-3">
          {showProperties && (
            <div className={showGrowth ? "md:col-span-2" : "md:col-span-3"}>
              <Board
                eyebrow="Supply"
                title="Property operations"
                action={
                  <button
                    type="button"
                    onClick={() => openModule("properties")}
                    className="text-xs font-bold text-[#087E73] hover:underline"
                  >
                    View all
                  </button>
                }
              >
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { label: "Live", value: k.activeListings },
                    { label: "Pending review", value: k.pendingListings },
                    { label: "Flagged", value: flaggedListings },
                    { label: "Expiring â‰¤7d", value: expiringSoon },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-[#F1F4F2] p-3"
                    >
                      <p className="text-xs font-bold uppercase tracking-wide text-[#78847F]">
                        {item.label}
                      </p>
                      <p className="mt-1 text-lg font-black text-[#26332F]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mb-1 mt-4 text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
                  Oldest awaiting review
                </p>
                {oldestPending.length === 0 ? (
                  <Empty text="No listings waiting on moderation." />
                ) : (
                  <div className="divide-y divide-[#F1F4F2]">
                    {oldestPending.map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => openModule("moderation")}
                        className="flex w-full items-center gap-3 py-2 text-left"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-[#26332F]">
                            {row.title}
                          </span>
                          <span className="block truncate text-xs text-[#78847F]">
                            {row.neighborhood} Â· {formatRwf(row.rentRwf)}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                          {formatDate(row.createdAt)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </Board>
            </div>
          )}

          {showGrowth && (
            <Board eyebrow="Demand" title="Marketplace growth">
              <p className="text-xs text-[#78847F]">
                Search demand by district over the last 7 days.
              </p>
              <div className="mt-3 space-y-2.5">
                {demand.map((row) => (
                  <div key={row.name}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-[#26332F]">
                        {row.name}
                      </span>
                      <span className="shrink-0 text-[#78847F]">
                        {row.searches}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-[#EEF2EF]">
                      <div
                        className="h-1.5 rounded-full bg-[#087E73]"
                        style={{
                          width: `${Math.max(
                            Math.round((row.searches / demandMax) * 100),
                            3,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#F1F4F2] pt-3 text-xs">
                <span className="text-[#78847F]">
                  {demandSearches} searches Â· {zeroRate}% zero-result
                </span>
                <button
                  type="button"
                  onClick={() => openModule("analytics")}
                  className="font-bold text-[#087E73] hover:underline"
                >
                  Analytics
                </button>
              </div>
            </Board>
          )}
        </div>
      )}

      <Board
        eyebrow="Audit"
        title="Recent activity"
        action={
          showActivity ? (
            <button
              type="button"
              onClick={() => openModule("audit")}
              className="text-xs font-bold text-[#087E73] hover:underline"
            >
              View log
            </button>
          ) : undefined
        }
      >
        {!showActivity || data.audit.length === 0 ? (
          <Empty text="No administrative activity recorded yet." />
        ) : (
          <div className="grid gap-x-6 md:grid-cols-2">
            {data.audit.slice(0, 8).map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-3 border-b border-[#F1F4F2] py-2 last:border-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#26332F]">
                    {row.action}
                  </p>
                  <p className="truncate text-xs text-[#78847F]">
                    {row.actor} Â· {row.entityType}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-[#9AA5A0]">
                  {formatDate(row.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Board>
    </div>
  );
}

function ModuleHeader({
  title,
  description,
  filter,
  setFilter,
  hideSearch,
}: {
  title: string;
  description: string;
  filter: string;
  setFilter: (value: string) => void;
  hideSearch?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#E5EAE7] pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
          {title}
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">{description}</p>
      </div>
      {!hideSearch && (
        <div className="relative w-full sm:max-w-xs">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA5A0]">
            <Icon name="search" className="h-4 w-4" />
          </span>
          <input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter this module..."
            className="min-h-10 w-full rounded-lg border border-[#E5EAE7] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#087E73]"
          />
        </div>
      )}
    </div>
  );
}

function Panel({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={"rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]" + (className ? " " + className : "")}>
      <div className="border-b border-[#F1F4F2] px-4 py-3">
        <h3 className="text-sm font-black text-[#26332F]">{title}</h3>
        <p className="text-xs text-[#78847F]">{description}</p>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-[#E5EAE7] bg-white p-2.5">
      <p className="text-xs font-bold uppercase tracking-wide text-[#78847F]">
        {label}
      </p>
      <p className="mt-1 text-sm font-black text-[#26332F]">{value}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-[#F7F8F7] px-2 py-1.5">
      <span className="text-xs font-bold uppercase tracking-wide text-[#78847F]">
        {label}
      </span>
      <span className="text-xs font-semibold text-[#26332F]">{value}</span>
    </div>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <span
      className={
        "rounded-full border px-2 py-0.5 text-xs font-bold capitalize " +
        statusTone(label)
      }
    >
      {label.replaceAll("_", " ")}
    </span>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-[#DDE4E0] bg-[#FBFCFB] px-3 py-6 text-center text-xs text-[#78847F]">
      {text}
    </p>
  );
}

function DemandTable({ rows }: { rows: DemandRow[] }) {
  if (rows.length === 0)
    return <Empty text="No search demand recorded yet." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[360px] text-left text-xs">
        <thead className="text-xs uppercase tracking-wide text-[#9AA5A0]">
          <tr>
            <th className="py-1 font-bold">Area</th>
            <th className="py-1 font-bold">Searches</th>
            <th className="py-1 font-bold">Zero results</th>
            <th className="py-1 font-bold">Avg results</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F4F2]">
          {rows.map((row) => (
            <tr key={row.name}>
              <td className="py-1.5 font-semibold text-[#26332F]">{row.name}</td>
              <td className="py-1.5 text-[#5C6964]">{row.searches}</td>
              <td className="py-1.5 text-[#5C6964]">{row.zeroResults}</td>
              <td className="py-1.5 text-[#5C6964]">{row.avgResults}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExportLink({ type, label }: { type: string; label: string }) {
  return (
    <a
      href={`/api/admin/export?type=${type}`}
      className={secondaryButton}
    >
      {label}
    </a>
  );
}

const thClass =
  "whitespace-nowrap px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]";
const tdClass = "px-3 py-2.5 align-top text-xs text-[#5C6964]";

function StatStrip({
  items,
}: {
  items: { label: string; value: string | number }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-[#E5EAE7] bg-white px-3 py-2.5"
        >
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
            {item.label}
          </p>
          <p className="mt-1 text-lg font-black text-[#26332F]">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

function MarketTable({
  children,
  minWidth = 720,
}: {
  children: React.ReactNode;
  minWidth?: number;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E5EAE7] bg-white">
      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse text-left"
          style={{ minWidth }}
        >
          {children}
        </table>
      </div>
    </div>
  );
}

function UsersModule({
  data,
  filter,
  setFilter,
  busy,
  request,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = filter.trim().toLowerCase();
  const rows = data.users.filter((row) =>
    `${row.fullName ?? ""} ${row.phoneNumber} ${row.email ?? ""} ${row.status} ${row.roles.join(" ")}`
      .toLowerCase()
      .includes(query),
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const count = (status: string) =>
    data.users.filter((row) => row.status === status).length;
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="User management"
        description={`${data.users.length} accounts. Review identity, roles, account status and internal notes.`}
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Accounts", value: data.users.length },
          { label: "Active", value: count("active") },
          { label: "Restricted", value: count("restricted") },
          { label: "Suspended", value: count("suspended") },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {rows.length} of {data.users.length}
        </p>
        <ExportLink type="users" label="Export users CSV" />
      </div>
      <MarketTable minWidth={860}>
        <thead className="border-b border-[#E5EAE7] bg-[#FAFBFA]">
          <tr>
            <th className={thClass}>User</th>
            <th className={thClass}>Roles</th>
            <th className={thClass}>Status</th>
            <th className={thClass + " text-right"}>Listings</th>
            <th className={thClass}>Joined</th>
            <th className={thClass + " text-right"}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F4F2]">
          {rows.map((row) => {
            const active = selectedId === row.id;
            return (
              <tr
                key={row.id}
                className={active ? "bg-[#F3F8F6]" : "hover:bg-[#FAFBFA]"}
              >
                <td className={tdClass}>
                  <p className="truncate font-black text-[#26332F]">
                    {row.fullName ?? "Unnamed user"}
                  </p>
                  <p className="truncate text-xs">
                    {row.phoneNumber}
                    {row.email ? ` / ${row.email}` : ""}
                  </p>
                </td>
                <td className={tdClass}>
                  {row.roles.length === 0 ? (
                    <span className="text-xs text-[#9AA5A0]">No roles</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {row.roles.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-[#EEF2EF] px-2 py-0.5 text-xs font-bold text-[#5C6964]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td className={tdClass}>
                  <Badge label={row.status} />
                </td>
                <td className={tdClass + " text-right tabular-nums"}>
                  {row.listingCount}
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  {formatDay(row.createdAt)}
                </td>
                <td className={tdClass + " text-right"}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(active ? null : row.id)}
                    className={secondaryButton}
                  >
                    {active ? "Close" : "Manage"}
                  </button>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="px-3 py-6">
                <Empty text="No users matched your filter." />
              </td>
            </tr>
          )}
        </tbody>
      </MarketTable>
      {selected && (
        <UserManage
          row={selected}
          busy={busy}
          request={request}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function UserManage({
  row,
  busy,
  request,
  onClose,
}: {
  row: UserRow;
  busy: string | null;
  request: RequestFn;
  onClose: () => void;
}) {
  const [role, setRole] = useState("renter");
  return (
    <section className="rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
            Account controls
          </p>
          <h3 className="truncate text-sm font-black text-[#26332F]">
            {row.fullName ?? "Unnamed user"}
          </h3>
          <p className="truncate text-xs text-[#78847F]">
            {row.phoneNumber}
            {row.email ? ` / ${row.email}` : ""}
          </p>
        </div>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Close
        </button>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <form
          className="space-y-2"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            await request("user_update", {
              userId: row.id,
              status: form.get("status"),
              adminNotes: form.get("adminNotes"),
            });
          }}
        >
          <label className="block text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
            Account status
          </label>
          <select
            name="status"
            defaultValue={row.status}
            className={fieldClass + " w-full"}
          >
            <option value="active">Active</option>
            <option value="restricted">Restricted</option>
            <option value="suspended">Suspended</option>
          </select>
          <label className="block text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
            Internal notes
          </label>
          <textarea
            name="adminNotes"
            defaultValue={row.adminNotes ?? ""}
            placeholder="Internal admin notes"
            className={fieldClass + " min-h-20 w-full py-1.5"}
          />
          <button
            type="submit"
            disabled={busy !== null}
            className={primaryButton + " w-full"}
          >
            Save status & notes
          </button>
        </form>
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
            Assign a role
          </label>
          <form
            className="flex gap-1.5"
            onSubmit={async (event) => {
              event.preventDefault();
              const ok = await request("user_role", {
                userId: row.id,
                role,
                mode: "add",
              });
              if (ok) setRole("renter");
            }}
          >
            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
              className={fieldClass + " flex-1"}
            >
              <option value="renter">renter</option>
              <option value="landlord">landlord</option>
              <option value="representative">representative</option>
              <option value="admin">admin</option>
              <option value="superadmin">superadmin</option>
            </select>
            <button
              type="submit"
              disabled={busy !== null}
              className={secondaryButton}
            >
              Add
            </button>
          </form>
          <label className="mt-2 block text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
            Current roles
          </label>
          <div className="flex flex-wrap gap-1">
            {row.roles.length === 0 && (
              <span className="text-xs text-[#9AA5A0]">No roles</span>
            )}
            {row.roles.map((item) => (
              <button
                key={item}
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  void request("user_role", {
                    userId: row.id,
                    role: item,
                    mode: "remove",
                  })
                }
                className="rounded-full border border-[#E5EAE7] bg-white px-2 py-0.5 text-xs font-bold text-[#5C6964] hover:border-red-200 hover:text-red-600"
              >
                Remove {item}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function LandlordsModule({
  data,
  filter,
  setFilter,
  busy,
  request,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
}) {
  const query = filter.trim().toLowerCase();
  const rows = data.landlords.filter((row) =>
    `${row.name} ${row.ownerName ?? ""} ${row.ownerPhone} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
  const totalListings = data.landlords.reduce(
    (sum, row) => sum + row.listingCount,
    0,
  );
  const totalVerified = data.landlords.reduce(
    (sum, row) => sum + row.verifiedCount,
    0,
  );
  const activeCount = data.landlords.filter(
    (row) => row.status === "active",
  ).length;
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Landlord organizations"
        description="Manage organizations, owners, verification coverage and account state."
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Organizations", value: data.landlords.length },
          { label: "Active", value: activeCount },
          { label: "Listings", value: totalListings },
          { label: "Verified", value: totalVerified },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {rows.length} of {data.landlords.length}
        </p>
        <ExportLink type="landlords" label="Export landlords CSV" />
      </div>
      <MarketTable minWidth={920}>
        <thead className="border-b border-[#E5EAE7] bg-[#FAFBFA]">
          <tr>
            <th className={thClass}>Organization</th>
            <th className={thClass}>Owner</th>
            <th className={thClass}>Status</th>
            <th className={thClass + " text-right"}>Listings</th>
            <th className={thClass + " text-right"}>Verified</th>
            <th className={thClass}>Created</th>
            <th className={thClass + " text-right"}>Status control</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F4F2]">
          {rows.map((row) => (
            <tr key={row.organizationId} className="hover:bg-[#FAFBFA]">
              <td className={tdClass}>
                <p className="truncate font-black text-[#26332F]">{row.name}</p>
              </td>
              <td className={tdClass}>
                <p className="truncate">{row.ownerName ?? "No owner name"}</p>
                <p className="truncate text-xs text-[#9AA5A0]">
                  {row.ownerPhone}
                </p>
              </td>
              <td className={tdClass}>
                <Badge label={row.status} />
              </td>
              <td className={tdClass + " text-right tabular-nums"}>
                {row.listingCount}
              </td>
              <td className={tdClass + " text-right tabular-nums"}>
                {row.verifiedCount}
              </td>
              <td className={tdClass + " whitespace-nowrap"}>
                {formatDay(row.createdAt)}
              </td>
              <td className={tdClass + " text-right"}>
                <form
                  className="flex items-center justify-end gap-1.5"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    await request("landlord_status", {
                      organizationId: row.organizationId,
                      status: form.get("status"),
                    });
                  }}
                >
                  <select
                    name="status"
                    defaultValue={row.status}
                    className={fieldClass}
                  >
                    <option value="active">Active</option>
                    <option value="restricted">Restricted</option>
                    <option value="suspended">Suspended</option>
                  </select>
                  <button
                    type="submit"
                    disabled={busy !== null}
                    className={secondaryButton}
                  >
                    Update
                  </button>
                </form>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-6">
                <Empty text="No landlords matched your filter." />
              </td>
            </tr>
          )}
        </tbody>
      </MarketTable>
    </div>
  );
}

function PropertiesModule({
  data,
  filter,
  setFilter,
  busy,
  request,
  can,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
  can: (permission: string) => boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = filter.trim().toLowerCase();
  const rows = data.listings.filter((row) =>
    `${row.title} ${row.neighborhood} ${row.landlordPhone} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const count = (status: string) =>
    data.listings.filter((row) => row.status === status).length;
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Property inventory"
        description={`${data.listings.length} listings. Suspend, restore, correct or feature any property.`}
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Listings", value: data.listings.length },
          { label: "Available", value: count("available") },
          { label: "Pending", value: count("pending") },
          {
            label: "Flagged",
            value: data.listings.filter((row) => row.flagged).length,
          },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {rows.length} of {data.listings.length}
        </p>
        <ExportLink type="properties" label="Export properties CSV" />
      </div>
      <MarketTable minWidth={1040}>
        <thead className="border-b border-[#E5EAE7] bg-[#FAFBFA]">
          <tr>
            <th className={thClass}>Property</th>
            <th className={thClass}>Landlord</th>
            <th className={thClass}>Status</th>
            <th className={thClass + " text-right"}>Views</th>
            <th className={thClass}>Verification</th>
            <th className={thClass}>Dates</th>
            <th className={thClass + " text-right"}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F4F2]">
          {rows.map((row) => {
            const active = selectedId === row.id;
            return (
              <tr
                key={row.id}
                className={active ? "bg-[#F3F8F6]" : "hover:bg-[#FAFBFA]"}
              >
                <td className={tdClass}>
                  <p className="truncate font-black text-[#26332F]">
                    {row.title}
                  </p>
                  <p className="truncate text-xs">
                    {row.neighborhood} / {row.propertyType}
                  </p>
                  <p className="flex flex-wrap items-center gap-1.5 truncate text-xs text-[#9AA5A0]">
                    {formatRwf(row.rentRwf)}
                    <AccommodationBadge mode={row.accommodationMode} />
                  </p>
                </td>
                <td className={tdClass}>
                  <p className="truncate">{row.landlordName}</p>
                  <p className="truncate text-xs text-[#9AA5A0]">
                    {row.landlordPhone}
                  </p>
                </td>
                <td className={tdClass}>
                  <div className="flex flex-col items-start gap-1">
                    <Badge label={row.status} />
                    {row.isFeatured && <Badge label="featured" />}
                    {row.flagged && <Badge label="flagged" />}
                  </div>
                </td>
                <td className={tdClass + " text-right tabular-nums"}>
                  {row.viewCount}
                </td>
                <td className={tdClass}>
                  <div className="space-y-0.5">
                    <p>
                      <span className="text-xs uppercase tracking-wide text-[#9AA5A0]">
                        Identity
                      </span>{" "}
                      <span
                        className={
                          "font-semibold " +
                          (row.identityVerifiedAt
                            ? "text-emerald-700"
                            : "text-[#9AA5A0]")
                        }
                      >
                        {row.identityVerifiedAt ? "Verified" : "Unverified"}
                      </span>
                    </p>
                    <p>
                      <span className="text-xs uppercase tracking-wide text-[#9AA5A0]">
                        Property
                      </span>{" "}
                      <span
                        className={
                          "font-semibold " +
                          (row.propertyVerifiedAt
                            ? "text-emerald-700"
                            : "text-[#9AA5A0]")
                        }
                      >
                        {row.propertyVerifiedAt ? "Verified" : "Unverified"}
                      </span>
                    </p>
                  </div>
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  <p>Created {formatDay(row.createdAt)}</p>
                  <p className="text-xs">Expires {formatDay(row.expiresAt)}</p>
                </td>
                <td className={tdClass + " text-right"}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(active ? null : row.id)}
                    className={secondaryButton}
                  >
                    {active ? "Close" : "Manage"}
                  </button>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-6">
                <Empty text="No properties matched your filter." />
              </td>
            </tr>
          )}
        </tbody>
      </MarketTable>
      {selected && (
        <ListingManage
          row={selected}
          busy={busy}
          request={request}
          can={can}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function ListingManage({
  row,
  busy,
  request,
  can,
  onClose,
}: {
  row: ListingRow;
  busy: string | null;
  request: RequestFn;
  can: (permission: string) => boolean;
  onClose: () => void;
}) {
  return (
    <section className="rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
            Property controls
          </p>
          <h3 className="truncate text-sm font-black text-[#26332F]">
            {row.title}
          </h3>
          <p className="flex flex-wrap items-center gap-1.5 truncate text-xs text-[#78847F]">
            <span>{row.neighborhood} / {row.propertyType} / {formatRwf(row.rentRwf)}</span>
            <AccommodationBadge mode={row.accommodationMode} />
          </p>
          <p className="truncate text-xs text-[#9AA5A0]">
            {row.landlordName} / {row.landlordPhone}
          </p>
        </div>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Close
        </button>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <div className="space-y-3">
          {row.moderationNote && (
            <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-xs text-amber-700">
              Moderation note: {row.moderationNote}
            </p>
          )}
          {row.flagged && row.flagReason && (
            <p className="rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-700">
              Flagged: {row.flagReason}
            </p>
          )}
          <div>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
              Quick actions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {can("properties.suspend") && row.status !== "suspended" && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    void request("listing_suspend", {
                      listingId: row.id,
                      note: "Suspended by admin",
                    })
                  }
                  className={dangerButton}
                >
                  Suspend
                </button>
              )}
              {can("properties.restore") && row.status === "suspended" && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    void request("listing_restore", { listingId: row.id })
                  }
                  className={secondaryButton}
                >
                  Restore
                </button>
              )}
              {can("properties.view") && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void request("feature", { listingId: row.id })}
                  className={secondaryButton}
                >
                  {row.isFeatured ? "Unfeature" : "Feature"}
                </button>
              )}
              {can("properties.approve") && !row.propertyVerifiedAt && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    void request("verify_property", { listingId: row.id })
                  }
                  className={secondaryButton}
                >
                  Verify property
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <MiniStat label="Views" value={row.viewCount} />
            <MiniStat
              label="Identity"
              value={row.identityVerifiedAt ? "Verified" : "No"}
            />
            <MiniStat
              label="Property"
              value={row.propertyVerifiedAt ? "Verified" : "No"}
            />
          </div>
          <p className="text-xs text-[#9AA5A0]">
            Created {formatDate(row.createdAt)} / Expires{" "}
            {formatDate(row.expiresAt)}
          </p>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
            Request correction
          </p>
          <form
            className="space-y-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              await request("listing_correction", {
                listingId: row.id,
                note: form.get("note"),
              });
            }}
          >
            <textarea
              name="note"
              required
              minLength={3}
              placeholder="Explain what must be corrected"
              className={fieldClass + " min-h-24 w-full py-1.5"}
            />
            <button
              type="submit"
              disabled={busy !== null}
              className={primaryButton + " w-full"}
            >
              Send correction request
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function ModerationModule({
  data,
  filter,
  setFilter,
  busy,
  request,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
}) {
  const query = filter.trim().toLowerCase();
  const rows = data.moderation.filter((row) =>
    `${row.listingTitle} ${row.status} ${row.reason ?? ""} ${row.assignedName ?? ""}`
      .toLowerCase()
      .includes(query),
  );
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Listing moderation"
        description="Assign reviewers and approve, reject or dismiss property submissions."
        filter={filter}
        setFilter={setFilter}
      />
      <div className="flex flex-wrap gap-2">
        <ExportLink type="moderation" label="Export moderation CSV" />
      </div>
      <div className="grid gap-2 xl:grid-cols-2">
        {rows.map((row) => (
          <article key={row.id} className="rounded-2xl border border-[#E5EAE7] bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-[#26332F]">{row.listingTitle}</p>
                <p className="truncate text-xs text-[#78847F]">
                  Assigned: {row.assignedName ?? "Unassigned"}
                </p>
              </div>
              <Badge label={row.status} />
            </div>
            {row.reason && (
              <p className="mt-1 rounded-lg bg-[#F7F8F7] px-2 py-1 text-xs text-[#5C6964]">
                Trigger: {row.reason}
              </p>
            )}
            {row.notes && (
              <p className="mt-1 text-xs text-[#78847F]">Notes: {row.notes}</p>
            )}
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              <form
                className="flex gap-1.5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  await request("moderation_assign", {
                    caseId: row.id,
                    staffId: form.get("staffId"),
                  });
                }}
              >
                <select name="staffId" defaultValue="" className={fieldClass + " flex-1"}>
                  <option value="">Unassign</option>
                  {data.staffOptions.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
                <button type="submit" disabled={busy !== null} className={secondaryButton}>
                  Assign
                </button>
              </form>
              <form
                className="flex gap-1.5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  await request("moderation_decide", {
                    caseId: row.id,
                    decision: form.get("decision"),
                    note: form.get("note"),
                  });
                }}
              >
                <select name="decision" className={fieldClass + " flex-1"}>
                  <option value="approved">Approve</option>
                  <option value="rejected">Reject</option>
                  <option value="dismissed">Dismiss</option>
                </select>
                <button type="submit" disabled={busy !== null} className={primaryButton}>
                  Decide
                </button>
                <input name="note" placeholder="Note" className={fieldClass + " w-20"} />
              </form>
            </div>
            <p className="mt-1 text-xs text-[#9AA5A0]">Created {formatDate(row.createdAt)}</p>
          </article>
        ))}
      </div>
      {rows.length === 0 && <Empty text="No moderation cases matched your filter." />}
    </div>
  );
}

function VerificationModule({
  data,
  filter,
  setFilter,
  busy,
  request,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
}) {
  const query = filter.trim().toLowerCase();
  const rows = data.verification.filter((row) =>
    `${row.listingTitle ?? ""} ${row.subjectType} ${row.status} ${row.assignedName ?? ""}`
      .toLowerCase()
      .includes(query),
  );
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Verification center"
        description="Approve identity and property evidence or request more information."
        filter={filter}
        setFilter={setFilter}
      />
      <div className="flex flex-wrap gap-2">
        <ExportLink type="verification" label="Export verification CSV" />
      </div>
      <div className="grid gap-2 xl:grid-cols-2">
        {rows.map((row) => (
          <article key={row.id} className="rounded-2xl border border-[#E5EAE7] bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-[#26332F]">
                  {row.listingTitle ?? `${row.subjectType} verification`}
                </p>
                <p className="text-xs text-[#78847F]">
                  {row.subjectType} / {row.assignedName ?? "Unassigned"}
                </p>
              </div>
              <Badge label={row.status} />
            </div>
            {row.evidenceSummary && (
              <p className="mt-1 rounded-lg bg-[#F7F8F7] px-2 py-1 text-xs text-[#5C6964]">
                {row.evidenceSummary}
              </p>
            )}
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              <form
                className="flex gap-1.5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  await request("verification_assign", {
                    caseId: row.id,
                    staffId: form.get("staffId"),
                  });
                }}
              >
                <select name="staffId" className={fieldClass + " flex-1"}>
                  <option value="">Unassign</option>
                  {data.staffOptions.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
                <button type="submit" disabled={busy !== null} className={secondaryButton}>
                  Assign
                </button>
              </form>
              <form
                className="flex gap-1.5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  await request("verification_decide", {
                    caseId: row.id,
                    decision: form.get("decision"),
                    note: form.get("note"),
                  });
                }}
              >
                <select name="decision" className={fieldClass + " flex-1"}>
                  <option value="approved">Approve</option>
                  <option value="rejected">Reject</option>
                  <option value="info_requested">Request info</option>
                </select>
                <input name="note" placeholder="Note" className={fieldClass + " w-20"} />
                <button type="submit" disabled={busy !== null} className={primaryButton}>
                  Decide
                </button>
              </form>
            </div>
            <p className="mt-1 text-xs text-[#9AA5A0]">Created {formatDate(row.createdAt)}</p>
          </article>
        ))}
      </div>
      {rows.length === 0 && <Empty text="No verification cases matched your filter." />}
    </div>
  );
}

function ComplaintsModule({
  data,
  filter,
  setFilter,
  busy,
  request,
  can,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
  can: (permission: string) => boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = filter.trim().toLowerCase();
  const rows = data.reports.filter((row) =>
    `${row.listingTitle} ${row.reason} ${row.seekerPhone} ${row.adminStatus}`
      .toLowerCase()
      .includes(query),
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const count = (status: string) =>
    data.reports.filter((row) => row.adminStatus === status).length;
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Complaints & reports"
        description="Investigate seeker reports. Confirming a false listing refunds the unlock credit."
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Reports", value: data.reports.length },
          { label: "Open", value: count("open") },
          { label: "Confirmed", value: count("confirmed_refunded") },
          { label: "Dismissed", value: count("dismissed") },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {rows.length} of {data.reports.length}
        </p>
        <ExportLink type="reports" label="Export reports CSV" />
      </div>
      <MarketTable minWidth={880}>
        <thead className="border-b border-[#E5EAE7] bg-[#FAFBFA]">
          <tr>
            <th className={thClass}>Listing</th>
            <th className={thClass}>Reporter</th>
            <th className={thClass}>Reason</th>
            <th className={thClass}>Status</th>
            <th className={thClass}>Reported</th>
            <th className={thClass + " text-right"}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F4F2]">
          {rows.map((row) => {
            const active = selectedId === row.id;
            return (
              <tr
                key={row.id}
                className={active ? "bg-[#F3F8F6]" : "hover:bg-[#FAFBFA]"}
              >
                <td className={tdClass}>
                  <p className="truncate font-black text-[#26332F]">
                    {row.listingTitle}
                  </p>
                  <p className="truncate text-xs text-[#9AA5A0]">
                    Listing {row.listingStatus}
                  </p>
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  {row.seekerPhone}
                </td>
                <td className={tdClass}>
                  <p className="line-clamp-2 max-w-[280px]">{row.reason}</p>
                </td>
                <td className={tdClass}>
                  <Badge label={row.adminStatus} />
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  {formatDay(row.createdAt)}
                </td>
                <td className={tdClass + " text-right"}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(active ? null : row.id)}
                    className={secondaryButton}
                  >
                    {active ? "Close" : "Manage"}
                  </button>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="px-3 py-6">
                <Empty text="No complaints matched your filter." />
              </td>
            </tr>
          )}
        </tbody>
      </MarketTable>
      {selected && (
        <ReportManage
          row={selected}
          busy={busy}
          request={request}
          can={can}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function ReportManage({
  row,
  busy,
  request,
  can,
  onClose,
}: {
  row: ReportRow;
  busy: string | null;
  request: RequestFn;
  can: (permission: string) => boolean;
  onClose: () => void;
}) {
  return (
    <section className="rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
            Report investigation
          </p>
          <h3 className="truncate text-sm font-black text-[#26332F]">
            {row.listingTitle}
          </h3>
          <p className="truncate text-xs text-[#78847F]">
            {row.seekerPhone} / listing {row.listingStatus}
          </p>
        </div>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Close
        </button>
      </div>
      <div className="space-y-3 p-4">
        <p className="rounded-lg bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700">
          {row.reason}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void request("report_confirm", { reportId: row.id })}
            className={primaryButton}
          >
            Confirm & refund
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void request("report_dismiss", { reportId: row.id })}
            className={secondaryButton}
          >
            Dismiss
          </button>
          {can("users.suspend") && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void request("ban", { reportId: row.id })}
              className={dangerButton}
            >
              Ban landlord phone
            </button>
          )}
        </div>
        <p className="text-xs text-[#9AA5A0]">
          Reported {formatDate(row.createdAt)}
        </p>
      </div>
    </section>
  );
}

function FraudModule({
  data,
  filter,
  setFilter,
  busy,
  request,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = filter.trim().toLowerCase();
  const rows = data.investigations.filter((row) =>
    `${row.caseNumber} ${row.category} ${row.priority} ${row.status} ${row.summary} ${row.assignedName ?? ""}`
      .toLowerCase()
      .includes(query),
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const count = (status: string) =>
    data.investigations.filter((row) => row.status === status).length;
  const critical = data.investigations.filter(
    (row) => row.priority === "critical" && row.status !== "closed",
  ).length;
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Fraud & investigations"
        description="Track suspected brokers, scams, duplicate listings and organized abuse."
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Cases", value: data.investigations.length },
          { label: "Open", value: count("open") },
          { label: "Investigating", value: count("investigating") },
          { label: "Critical", value: critical },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {rows.length} of {data.investigations.length}
        </p>
        <ExportLink
          type="investigations"
          label="Export investigations CSV"
        />
      </div>
      <MarketTable minWidth={1000}>
        <thead className="border-b border-[#E5EAE7] bg-[#FAFBFA]">
          <tr>
            <th className={thClass}>Case</th>
            <th className={thClass}>Summary</th>
            <th className={thClass}>Priority</th>
            <th className={thClass}>Assignee</th>
            <th className={thClass}>Status</th>
            <th className={thClass}>Listing</th>
            <th className={thClass + " text-right"}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F4F2]">
          {rows.map((row) => {
            const active = selectedId === row.id;
            return (
              <tr
                key={row.id}
                className={active ? "bg-[#F3F8F6]" : "hover:bg-[#FAFBFA]"}
              >
                <td className={tdClass}>
                  <p className="truncate font-black text-[#26332F]">
                    {row.caseNumber}
                  </p>
                  <p className="truncate text-xs capitalize text-[#9AA5A0]">
                    {row.category}
                  </p>
                </td>
                <td className={tdClass}>
                  <p className="line-clamp-2 max-w-[260px]">{row.summary}</p>
                </td>
                <td className={tdClass}>
                  <Badge label={row.priority} />
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  {row.assignedName ?? "Unassigned"}
                </td>
                <td className={tdClass}>
                  <Badge label={row.status} />
                </td>
                <td className={tdClass}>
                  <p className="truncate max-w-[180px]">
                    {row.listingTitle ?? "-"}
                  </p>
                </td>
                <td className={tdClass + " text-right"}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(active ? null : row.id)}
                    className={secondaryButton}
                  >
                    {active ? "Close" : "Manage"}
                  </button>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-6">
                <Empty text="No investigations matched your filter." />
              </td>
            </tr>
          )}
        </tbody>
      </MarketTable>
      {selected && (
        <InvestigationManage
          row={selected}
          staffOptions={data.staffOptions}
          busy={busy}
          request={request}
          onClose={() => setSelectedId(null)}
        />
      )}
      <Panel
        title="Open investigation"
        description="Create a case for a listing, user or phone pattern."
      >
        <form
          className="grid gap-1.5 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            await request("investigation_save", {
              summary: form.get("summary"),
              category: form.get("category"),
              priority: form.get("priority"),
              status: "open",
              subjectType: form.get("subjectType"),
              listingId: form.get("listingId"),
              staffId: form.get("staffId"),
            });
          }}
        >
          <textarea
            name="summary"
            required
            placeholder="Investigation summary"
            className={fieldClass + " min-h-16 w-full py-1.5 sm:col-span-2"}
          />
          <select name="category" className={fieldClass}>
            <option value="fraud">Fraud</option>
            <option value="broker">Broker</option>
            <option value="duplicate">Duplicate</option>
            <option value="abuse">Abuse</option>
            <option value="payment">Payment</option>
          </select>
          <select name="priority" className={fieldClass}>
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <select name="subjectType" className={fieldClass}>
            <option value="listing">Listing</option>
            <option value="user">User</option>
            <option value="phone">Phone</option>
          </select>
          <select name="listingId" className={fieldClass}>
            <option value="">No linked listing</option>
            {data.listings.slice(0, 100).map((listing) => (
              <option key={listing.id} value={listing.id}>
                {listing.title}
              </option>
            ))}
          </select>
          <select name="staffId" className={fieldClass}>
            <option value="">Unassigned</option>
            {data.staffOptions.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy !== null}
            className={primaryButton}
          >
            Create case
          </button>
        </form>
      </Panel>
    </div>
  );
}

function InvestigationManage({
  row,
  staffOptions,
  busy,
  request,
  onClose,
}: {
  row: InvestigationRow;
  staffOptions: AdminData["staffOptions"];
  busy: string | null;
  request: RequestFn;
  onClose: () => void;
}) {
  return (
    <section className="rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">
            {row.caseNumber}
          </p>
          <h3 className="truncate text-sm font-black text-[#26332F]">
            {row.summary}
          </h3>
          <p className="truncate text-xs capitalize text-[#78847F]">
            {row.category} / {row.priority} /{" "}
            {row.assignedName ?? "Unassigned"}
          </p>
        </div>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Close
        </button>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge label={row.status} />
            <Badge label={row.priority} />
            <span className="rounded-full bg-[#EEF2EF] px-2 py-0.5 text-xs font-bold capitalize text-[#5C6964]">
              {row.category}
            </span>
          </div>
          <p className="rounded-lg bg-[#F7F8F7] px-2.5 py-2 text-xs text-[#5C6964]">
            {row.summary}
          </p>
          {row.listingTitle && (
            <p className="text-xs text-[#78847F]">
              Listing: {row.listingTitle}
            </p>
          )}
          <p className="text-xs text-[#9AA5A0]">
            Opened {formatDate(row.createdAt)}
          </p>
          {row.resolution && (
            <p className="rounded-lg bg-emerald-50 px-2.5 py-2 text-xs text-emerald-700">
              Resolution: {row.resolution}
            </p>
          )}
        </div>
        <form
          className="space-y-2"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            await request("investigation_save", {
              investigationId: row.id,
              summary: row.summary,
              category: row.category,
              priority: row.priority,
              status: form.get("status"),
              staffId: form.get("staffId"),
              resolution: form.get("resolution"),
            });
          }}
        >
          <p className="text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
            Update case
          </p>
          <select
            name="status"
            defaultValue={row.status}
            className={fieldClass + " w-full"}
          >
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="monitoring">Monitoring</option>
            <option value="closed">Closed</option>
          </select>
          <select name="staffId" defaultValue="" className={fieldClass + " w-full"}>
            <option value="">Unassigned</option>
            {staffOptions.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          <textarea
            name="resolution"
            defaultValue={row.resolution ?? ""}
            placeholder="Resolution notes"
            className={fieldClass + " min-h-20 w-full py-1.5"}
          />
          <button
            type="submit"
            disabled={busy !== null}
            className={primaryButton + " w-full"}
          >
            Save case
          </button>
        </form>
      </div>
    </section>
  );
}

function SupportModule({
  data,
  filter,
  setFilter,
  busy,
  request,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = filter.trim().toLowerCase();
  const rows = data.support.filter((row) =>
    `${row.ticketNumber} ${row.subject} ${row.requesterPhone} ${row.category} ${row.status} ${row.assignedName ?? ""}`
      .toLowerCase()
      .includes(query),
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const count = (status: string) =>
    data.support.filter((row) => row.status === status).length;
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Support center"
        description="Assign tickets, reply to users and resolve issues with SLA context."
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Tickets", value: data.support.length },
          { label: "Open", value: count("open") },
          { label: "In progress", value: count("in_progress") },
          { label: "Resolved", value: count("resolved") },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {rows.length} of {data.support.length}
        </p>
        <ExportLink type="support" label="Export support CSV" />
      </div>
      <MarketTable minWidth={980}>
        <thead className="border-b border-[#E5EAE7] bg-[#FAFBFA]">
          <tr>
            <th className={thClass}>Ticket</th>
            <th className={thClass}>Requester</th>
            <th className={thClass}>Status</th>
            <th className={thClass}>Priority</th>
            <th className={thClass}>Assignee</th>
            <th className={thClass}>SLA due</th>
            <th className={thClass + " text-right"}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F4F2]">
          {rows.map((row) => {
            const active = selectedId === row.id;
            return (
              <tr
                key={row.id}
                className={active ? "bg-[#F3F8F6]" : "hover:bg-[#FAFBFA]"}
              >
                <td className={tdClass}>
                  <p className="truncate text-xs font-black text-[#087E73]">
                    {row.ticketNumber}
                  </p>
                  <p className="truncate font-black text-[#26332F]">
                    {row.subject}
                  </p>
                </td>
                <td className={tdClass}>
                  <p className="whitespace-nowrap">{row.requesterPhone}</p>
                  <p className="text-xs text-[#9AA5A0]">{row.category}</p>
                </td>
                <td className={tdClass}>
                  <Badge label={row.status} />
                </td>
                <td className={tdClass}>
                  <Badge label={row.priority} />
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  {row.assignedName ?? "Unassigned"}
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  {formatDay(row.slaDueAt)}
                </td>
                <td className={tdClass + " text-right"}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(active ? null : row.id)}
                    className={secondaryButton}
                  >
                    {active ? "Close" : "Manage"}
                  </button>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-6">
                <Empty text="No support tickets matched your filter." />
              </td>
            </tr>
          )}
        </tbody>
      </MarketTable>
      {selected && (
        <SupportManage
          row={selected}
          staffOptions={data.staffOptions}
          busy={busy}
          request={request}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function SupportManage({
  row,
  staffOptions,
  busy,
  request,
  onClose,
}: {
  row: SupportRow;
  staffOptions: AdminData["staffOptions"];
  busy: string | null;
  request: RequestFn;
  onClose: () => void;
}) {
  return (
    <section className="rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#087E73]">
            {row.ticketNumber}
          </p>
          <h3 className="truncate text-sm font-black text-[#26332F]">
            {row.subject}
          </h3>
          <p className="truncate text-xs text-[#78847F]">
            {row.requesterPhone} / {row.category} / {row.priority}
          </p>
        </div>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Close
        </button>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <div className="space-y-3">
          <p className="max-h-40 overflow-y-auto rounded-lg bg-[#F7F8F7] px-2.5 py-2 text-xs text-[#5C6964]">
            {row.description}
          </p>
          {row.listingTitle && (
            <p className="text-xs text-[#78847F]">
              Listing: {row.listingTitle}
            </p>
          )}
          <p className="text-xs text-[#9AA5A0]">
            Assigned: {row.assignedName ?? "Unassigned"} / SLA{" "}
            {formatDate(row.slaDueAt)} / Created {formatDate(row.createdAt)}
          </p>
          <div>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
              Assign ticket
            </p>
            <form
              className="flex gap-1.5"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                await request("support_assign", {
                  ticketId: row.id,
                  staffId: form.get("staffId"),
                });
              }}
            >
              <select name="staffId" className={fieldClass + " flex-1"}>
                <option value="">Unassign</option>
                {staffOptions.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={busy !== null}
                className={secondaryButton}
              >
                Assign
              </button>
            </form>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
              Ticket status
            </p>
            <form
              className="flex gap-1.5"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                await request("support_status", {
                  ticketId: row.id,
                  status: form.get("status"),
                });
              }}
            >
              <select
                name="status"
                defaultValue={row.status}
                className={fieldClass + " flex-1"}
              >
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="waiting">Waiting</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              <button
                type="submit"
                disabled={busy !== null}
                className={primaryButton}
              >
                Update
              </button>
            </form>
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
            Reply to ticket
          </p>
          <form
            className="space-y-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              await request("support_reply", {
                ticketId: row.id,
                message: form.get("message"),
                internal: form.get("internal") === "on",
              });
            }}
          >
            <textarea
              name="message"
              required
              placeholder="Reply message"
              className={fieldClass + " min-h-32 w-full py-1.5"}
            />
            <label className="flex items-center gap-2 text-xs font-semibold text-[#5C6964]">
              <input type="checkbox" name="internal" /> Internal note only
            </label>
            <button
              type="submit"
              disabled={busy !== null}
              className={primaryButton + " w-full"}
            >
              Send reply
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function StaffModule({
  data,
  filter,
  setFilter,
  busy,
  request,
  generatedInvite,
  setGeneratedInvite,
  generatedPassword,
  setGeneratedPassword,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
  generatedInvite: { url: string; identifier: string } | null;
  setGeneratedInvite: (
    value: { url: string; identifier: string } | null,
  ) => void;
  generatedPassword: string | null;
  setGeneratedPassword: (value: string | null) => void;
}) {
  const [inviteCopied, setInviteCopied] = useState(false);
  const query = filter.trim().toLowerCase();
  const rows = data.staff.filter((row) =>
    `${row.name} ${row.identifier} ${row.role} ${row.adminLevel} ${row.department ?? ""} ${row.invitationStatus}`
      .toLowerCase()
      .includes(query),
  );
  const [inviteRole, setInviteRole] = useState("moderator");
  const [adminLevel, setAdminLevel] = useState("national");
  const [provinceCode, setProvinceCode] = useState("");
  const roleDefaultLevel: Record<string, string> = {
    district_admin: "district",
    province_admin: "province",
    national_admin: "national",
    admin: "superadmin",
    superadmin: "superadmin",
  };
  const districts = data.locations.districts.filter(
    (district) => String(district.provinceCode) === provinceCode,
  );
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const selected = rows.find((row) => row.id === selectedStaffId) ?? null;
  const activeCount = data.staff.filter((row) => row.isActive).length;
  const invitedCount = data.staff.filter(
    (row) => row.invitationStatus === "invited",
  ).length;
  const mfaCount = data.staff.filter((row) => row.mfaEnabled).length;
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Staff & administrators"
        description="Invite staff, scope them to a province or district and control access."
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Staff", value: data.staff.length },
          { label: "Active", value: activeCount },
          { label: "Invited", value: invitedCount },
          { label: "MFA enabled", value: mfaCount },
        ]}
      />
      {generatedInvite && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-xs font-bold text-emerald-800">Invite link generated</p>
          <p className="mt-1 text-xs text-emerald-700">
            Send this link to {generatedInvite.identifier}. It expires in 7 days.
          </p>
          <p className="mt-1 break-all rounded-lg bg-white px-2 py-1 text-xs text-emerald-700">
            {generatedInvite.url}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard
                  .writeText(generatedInvite.url)
                  .then(() => setInviteCopied(true))
                  .catch(() => setInviteCopied(false));
              }}
              className={primaryButton}
            >
              {inviteCopied ? "Copied" : "Copy link"}
            </button>
            {generatedInvite.identifier.includes("@") && (
              <a
                href={`mailto:${generatedInvite.identifier}?subject=${encodeURIComponent("Your HomeLinka staff invitation")}&body=${encodeURIComponent(`You have been invited to the HomeLinka admin team.\n\nActivate your account within 7 days:\n${generatedInvite.url}`)}`}
                className={secondaryButton}
              >
                Open email draft
              </a>
            )}
            <a
              href={generatedInvite.url}
              target="_blank"
              rel="noreferrer"
              className={secondaryButton}
            >
              Open invite
            </a>
            <button type="button" onClick={() => setGeneratedInvite(null)} className={secondaryButton}>
              Dismiss
            </button>
          </div>
        </div>
      )}
      {generatedPassword && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-bold text-amber-800">One-time password</p>
          <p className="mt-1 rounded-lg bg-white px-2 py-1 text-xs font-mono text-amber-700">
            {generatedPassword}
          </p>
          <button type="button" onClick={() => setGeneratedPassword(null)} className="mt-1 text-xs font-bold text-amber-700 underline">
            Dismiss
          </button>
        </div>
      )}
      <Panel title="Invite staff member" description="New staff receive an invite link and must set a password.">
        <form
          className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const result = await request("staff_create", {
              name: form.get("name"),
              identifier: form.get("identifier"),
              role: form.get("role"),
              adminLevel: form.get("adminLevel"),
              department: form.get("department"),
              customRoleId: form.get("customRoleId"),
              provinceCode: form.get("provinceCode"),
              districtCode: form.get("districtCode"),
            });
            if (result?.inviteUrl) {
              setGeneratedInvite({
                url: String(result.inviteUrl),
                identifier: String(result.identifier ?? ""),
              });
              setInviteCopied(false);
            }
            (event.target as HTMLFormElement).reset();
            setInviteRole("moderator");
            setAdminLevel("national");
            setProvinceCode("");
          }}
        >
          <input name="name" required placeholder="Full name" className={fieldClass} />
          <input name="identifier" required placeholder="Email or phone" className={fieldClass} />
          <select
            name="role"
            value={inviteRole}
            onChange={(event) => {
              const next = event.target.value;
              setInviteRole(next);
              setAdminLevel(roleDefaultLevel[next] ?? "national");
            }}
            className={fieldClass}
          >
            {data.staffRoles.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
          <select name="customRoleId" className={fieldClass}>
            <option value="">Base role permissions</option>
            {data.roles
              .filter((role) => role.isActive)
              .map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
          </select>
          <select
            name="adminLevel"
            value={adminLevel}
            onChange={(event) => setAdminLevel(event.target.value)}
            className={fieldClass}
          >
            {data.adminLevels.map((level) => (
              <option key={level.value} value={level.value}>
                {level.label}
              </option>
            ))}
          </select>
          <select
            name="provinceCode"
            value={provinceCode}
            onChange={(event) => setProvinceCode(event.target.value)}
            disabled={adminLevel === "national"}
            className={fieldClass}
          >
            <option value="">Select province</option>
            {data.locations.provinces.map((province) => (
              <option key={province.code} value={province.code}>
                {province.name}
              </option>
            ))}
          </select>
          <select
            name="districtCode"
            disabled={adminLevel !== "district"}
            className={fieldClass}
          >
            <option value="">Select district</option>
            {districts.map((district) => (
              <option key={district.code} value={district.code}>
                {district.name}
              </option>
            ))}
          </select>
          <input name="department" placeholder="Department (optional)" className={fieldClass} />
          <button type="submit" disabled={busy !== null} className={primaryButton}>
            Send invite
          </button>
        </form>
      </Panel>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {rows.length} of {data.staff.length}
        </p>
        <ExportLink type="staff" label="Export staff CSV" />
      </div>
      <MarketTable minWidth={1040}>
        <thead className="border-b border-[#E5EAE7] bg-[#FAFBFA]">
          <tr>
            <th className={thClass}>Staff</th>
            <th className={thClass}>Role</th>
            <th className={thClass}>Access</th>
            <th className={thClass}>Status</th>
            <th className={thClass}>Last login</th>
            <th className={thClass}>Joined</th>
            <th className={thClass + " text-right"}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F4F2]">
          {rows.map((row) => {
            const active = selectedStaffId === row.id;
            return (
              <tr
                key={row.id}
                className={active ? "bg-[#F3F8F6]" : "hover:bg-[#FAFBFA]"}
              >
                <td className={tdClass}>
                  <p className="truncate font-black text-[#26332F]">
                    {row.name}
                  </p>
                  <p className="truncate text-xs text-[#9AA5A0]">
                    {row.identifier}
                  </p>
                </td>
                <td className={tdClass}>
                  <p className="capitalize">{row.role}</p>
                  <p className="truncate text-xs text-[#9AA5A0]">
                    {row.customRoleName ?? "Base role"}
                    {row.department ? ` / ${row.department}` : ""}
                  </p>
                </td>
                <td className={tdClass}>
                  <p className="capitalize">{row.adminLevel}</p>
                  <p className="truncate text-xs text-[#9AA5A0]">
                    {row.scopes.length === 0
                      ? "No geographic scope"
                      : row.scopes
                          .map((s) =>
                            s.level === "district"
                              ? `${s.districtName ?? "District"} (${s.provinceName ?? s.provinceCode})`
                              : `${s.provinceName ?? "Province"}`,
                          )
                          .join(", ")}
                  </p>
                </td>
                <td className={tdClass}>
                  <div className="flex flex-col items-start gap-1">
                    <Badge
                      label={row.isActive ? "active" : row.invitationStatus}
                    />
                    {row.mfaEnabled && <Badge label="mfa" />}
                  </div>
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  {formatDay(row.lastLoginAt)}
                </td>
                <td className={tdClass + " whitespace-nowrap"}>
                  {formatDay(row.createdAt)}
                </td>
                <td className={tdClass + " text-right"}>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedStaffId(active ? null : row.id)
                    }
                    className={secondaryButton}
                  >
                    {active ? "Close" : "Manage"}
                  </button>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-6">
                <Empty text="No staff matched your filter." />
              </td>
            </tr>
          )}
        </tbody>
      </MarketTable>
      {selected && (
        <StaffManage
          row={selected}
          data={data}
          busy={busy}
          request={request}
          onClose={() => setSelectedStaffId(null)}
          setGeneratedInvite={setGeneratedInvite}
          setGeneratedPassword={setGeneratedPassword}
          setInviteCopied={setInviteCopied}
        />
      )}
    </div>
  );
}

function staffWorkspacePath(row: StaffRow) {
  if (row.role === "district_admin" || row.adminLevel === "district") return "/district";
  if (row.role === "province_admin" || row.adminLevel === "province") return "/province";
  if (row.role === "national_admin") return "/national";
  if (row.role === "admin" || row.role === "superadmin") return "/admin";
  return "/admin";
}

function StaffManage({
  row,
  data,
  busy,
  request,
  onClose,
  setGeneratedInvite,
  setGeneratedPassword,
  setInviteCopied,
}: {
  row: StaffRow;
  data: AdminData;
  busy: string | null;
  request: RequestFn;
  onClose: () => void;
  setGeneratedInvite: (value: { url: string; identifier: string } | null) => void;
  setGeneratedPassword: (value: string | null) => void;
  setInviteCopied: (value: boolean) => void;
}) {
  const [scopeLevel, setScopeLevel] = useState(row.adminLevel === "district" ? "district" : row.adminLevel === "province" ? "province" : "national");
  const [scopeProvince, setScopeProvince] = useState(String(row.scopes[0]?.provinceCode ?? ""));
  const [scopeDistrict, setScopeDistrict] = useState(String(row.scopes[0]?.districtCode ?? ""));
  const scopeDistricts = data.locations.districts.filter((d) => String(d.provinceCode) === scopeProvince);
  const workspace = staffWorkspacePath(row);
  const scopeLabel = row.scopes.length === 0
    ? "No geographic scope"
    : row.scopes.map((s) => (s.level === "district" ? `${s.districtName ?? "District"} (${s.provinceName ?? s.provinceCode})` : `${s.provinceName ?? "Province"}`)).join(", ");

  return (
    <section className="rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
      <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">Staff access</p>
          <h3 className="truncate text-sm font-black text-[#26332F]">{row.name}</h3>
          <p className="truncate text-xs text-[#78847F]">{row.identifier} / {row.role} / {row.adminLevel}</p>
          <p className="mt-1 text-xs text-[#087E73]">Scope: {scopeLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <a href={workspace} target="_blank" rel="noreferrer" className={secondaryButton}>Open workspace</a>
          <button type="button" onClick={onClose} className={secondaryButton}>Close</button>
        </div>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
        <form
          className="space-y-2"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            await request("staff_update", {
              staffId: row.id,
              role: form.get("role"),
              customRoleId: form.get("customRoleId"),
              isActive: form.get("isActive") === "on",
            });
          }}
        >
          <p className="text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">Role & access state</p>
          <select name="role" defaultValue={row.role} className={fieldClass + " w-full"}>
            {data.staffRoles.map((role) => (
              <option key={role.value} value={role.value}>{role.label}</option>
            ))}
          </select>
          <select name="customRoleId" defaultValue={row.customRoleId ?? ""} className={fieldClass + " w-full"}>
            <option value="">Base role permissions</option>
            {data.roles.filter((role) => role.isActive || role.id === row.customRoleId).map((role) => (
              <option key={role.id} value={role.id}>{role.name}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#5C6964]">
            <input type="checkbox" name="isActive" defaultChecked={row.isActive} /> Active account
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="submit" disabled={busy !== null} className={primaryButton + " w-full"}>Save access</button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void request("staff_update", { staffId: row.id, role: row.role, customRoleId: row.customRoleId ?? "", isActive: !row.isActive }, `toggle-${row.id}`)}
              className={(row.isActive ? dangerButton : primaryButton) + " w-full"}
            >
              {row.isActive ? "Suspend now" : "Activate now"}
            </button>
          </div>
          <p className="text-[11px] text-[#78847F]">Suspending/activating revokes existing sessions. Geographic admins need a scope before activation.</p>
        </form>

        <form
          className="space-y-2"
          onSubmit={async (event) => {
            event.preventDefault();
            await request("staff_scopes_set", {
              staffId: row.id,
              level: scopeLevel,
              provinceCode: scopeLevel === "national" ? undefined : scopeProvince,
              districtCode: scopeLevel === "district" ? scopeDistrict : undefined,
            }, `scope-${row.id}`);
          }}
        >
          <p className="text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">Geographic scope</p>
          <select value={scopeLevel} onChange={(e) => setScopeLevel(e.target.value)} className={fieldClass + " w-full"}>
            <option value="national">National (no geographic limit)</option>
            <option value="province">Province</option>
            <option value="district">District</option>
          </select>
          <select value={scopeProvince} onChange={(e) => { setScopeProvince(e.target.value); setScopeDistrict(""); }} disabled={scopeLevel === "national"} className={fieldClass + " w-full"}>
            <option value="">Select province</option>
            {data.locations.provinces.map((province) => <option key={province.code} value={province.code}>{province.name}</option>)}
          </select>
          <select value={scopeDistrict} onChange={(e) => setScopeDistrict(e.target.value)} disabled={scopeLevel !== "district"} className={fieldClass + " w-full"}>
            <option value="">Select district</option>
            {scopeDistricts.map((district) => <option key={district.code} value={district.code}>{district.name}</option>)}
          </select>
          <button type="submit" disabled={busy !== null} className={primaryButton + " w-full"}>Save scope</button>
          <p className="text-[11px] text-[#78847F]">Scope controls what district/province data this admin can see. SuperAdmin can change this any time.</p>
        </form>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">Account actions</p>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" disabled={busy !== null} onClick={async () => { const result = await request("staff_reset", { staffId: row.id }, `reset-${row.id}`); if (result?.password) setGeneratedPassword(String(result.password)); }} className={secondaryButton}>Reset password</button>
            <button type="button" disabled={busy !== null} onClick={() => void request("staff_revoke_sessions", { staffId: row.id }, `revoke-${row.id}`)} className={secondaryButton}>Revoke sessions</button>
            <button type="button" disabled={busy !== null} onClick={async () => { const result = await request("staff_resend_invite", { staffId: row.id }, `resend-${row.id}`); if (result?.inviteUrl) { setGeneratedInvite({ url: String(result.inviteUrl), identifier: String(result.identifier ?? row.identifier) }); setInviteCopied(false); } }} className={secondaryButton}>Resend invite</button>
            <button type="button" disabled={busy !== null} onClick={() => void request("staff_cancel_invite", { staffId: row.id }, `cancel-${row.id}`)} className={dangerButton}>Cancel invite</button>
          </div>
          <div className="mt-2 space-y-0.5 rounded-lg bg-[#F7F8F7] px-2.5 py-2 text-xs text-[#78847F]">
            <p>Department: {row.department ?? "None"}</p>
            <p>Custom role: {row.customRoleName ?? "Base role"}</p>
            <p>MFA: {row.mfaEnabled ? "Enabled" : "Not enabled"}</p>
            <p>Last login: {formatDate(row.lastLoginAt)}</p>
            <p>Joined: {formatDate(row.createdAt)}</p>
            <p>Workspace: {workspace}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function RolesModule({
  data,
  busy,
  request,
}: {
  data: AdminData;
  busy: string | null;
  request: RequestFn;
}) {
  const [baseRole, setBaseRole] = useState("operations");
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <div className="space-y-4">
      <div className="border-b border-[#E5EAE7] pb-4">
        <h1 className="text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
          Roles & permissions
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          Build custom roles on top of base staff roles. National SuperAdmins can
          assign these roles to staff.
        </p>
      </div>
      <StatStrip
        items={[
          { label: "Custom roles", value: data.roles.length },
          {
            label: "Active",
            value: data.roles.filter((role) => role.isActive).length,
          },
          {
            label: "Disabled",
            value: data.roles.filter((role) => !role.isActive).length,
          },
          { label: "Permissions", value: data.permissionCatalog.length },
        ]}
      />
      <div className="grid gap-3 xl:grid-cols-[1fr_1.1fr]">
        <Panel title="Existing roles" description="Custom roles stored in the platform.">
          {data.roles.length === 0 ? (
            <Empty text="No custom roles yet. Create the first role." />
          ) : (
            <div className="space-y-2">
              {data.roles.map((role) => (
                <div key={role.id} className="rounded-xl border border-[#E5EAE7] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black text-[#26332F]">
                        {role.name}
                      </p>
                      <p className="text-xs text-[#78847F]">
                        {role.description ?? "No description"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge label={role.isActive ? "active" : "disabled"} />
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() =>
                          void request("role_toggle", {
                            roleId: role.id,
                            isActive: !role.isActive,
                          })
                        }
                        className={secondaryButton}
                      >
                        {role.isActive ? "Disable" : "Enable"}
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="rounded-full bg-[#EEF2EF] px-2 py-0.5 text-xs font-bold capitalize text-[#5C6964]">
                      Base: {role.baseRole}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-3 break-words text-xs text-[#5C6964]">
                    {role.permissions}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel title="Create role" description="Select only the permissions this role needs.">
          <form
            className="space-y-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const result = await request("role_save", {
                name: form.get("name"),
                description: form.get("description"),
                baseRole,
                permissions: selected,
              });
              if (result) {
                setSelected([]);
                (event.target as HTMLFormElement).reset();
              }
            }}
          >
            <input name="name" required placeholder="Role name" className={fieldClass + " w-full"} />
            <input name="description" placeholder="Description" className={fieldClass + " w-full"} />
            <select value={baseRole} onChange={(event) => setBaseRole(event.target.value)} className={fieldClass + " w-full"}>
              {data.staffRoles.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
                Permissions
              </span>
              <span className="text-xs font-bold text-[#087E73]">
                {selected.length} selected
              </span>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-[#E5EAE7] p-2">
              {data.permissionCatalog.map((permission) => (
                <label key={permission.value} className="flex items-start gap-2 text-xs text-[#5C6964]">
                  <input
                    type="checkbox"
                    checked={selected.includes(permission.value)}
                    onChange={(event) =>
                      setSelected((current) =>
                        event.target.checked
                          ? [...current, permission.value]
                          : current.filter((item) => item !== permission.value),
                      )
                    }
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block font-bold text-[#26332F]">{permission.label}</span>
                    <span className="text-xs text-[#9AA5A0]">{permission.group}</span>
                  </span>
                </label>
              ))}
            </div>
            <button type="submit" disabled={busy !== null} className={primaryButton + " w-full"}>
              Save role
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

function GeographyModule({
  data,
  filter,
  setFilter,
  busy,
  request,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
}) {
  const query = filter.trim().toLowerCase();
  const corrections = data.locationCorrections.filter((row) =>
    `${row.locationLevel} ${row.locationCode} ${row.currentName ?? ""} ${row.proposedName} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Geography & corrections"
        description="Review location data quality and approve name corrections."
        filter={filter}
        setFilter={setFilter}
      />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <MiniStat label="Provinces" value={data.locations.provinces.length} />
        <MiniStat label="Districts" value={data.locations.districts.length} />
        <MiniStat label="Sectors" value={data.locations.sectorCount} />
        <MiniStat label="Cells" value={data.locations.cellCount} />
        <MiniStat label="Villages" value={data.locations.villageCount} />
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel title="Location corrections" description="Proposed changes from the field.">
          {corrections.length === 0 ? (
            <Empty text="No location corrections yet." />
          ) : (
            <div className="space-y-2">
              {corrections.map((row) => (
                <div key={row.id} className="rounded-xl border border-[#E5EAE7] p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-black text-[#26332F]">
                        {row.locationLevel} / {row.locationCode}
                      </p>
                      <p className="text-xs text-[#78847F]">
                        {row.currentName ?? "Unknown"} â†’ {row.proposedName}
                      </p>
                    </div>
                    <Badge label={row.status} />
                  </div>
                  <p className="mt-1 text-xs text-[#5C6964]">{row.note}</p>
                  <div className="mt-1.5 flex gap-1.5">
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void request("location_correction_review", { correctionId: row.id, decision: "approved" })}
                      className={primaryButton}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void request("location_correction_review", { correctionId: row.id, decision: "rejected" })}
                      className={dangerButton}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel title="Administrative units" description="Province and district coverage.">
          <div className="max-h-96 space-y-1 overflow-y-auto">
            {data.locations.provinces.map((province) => (
              <div key={province.code} className="rounded-lg border border-[#F1F4F2] px-2 py-1.5">
                <p className="text-xs font-bold text-[#26332F]">{province.name}</p>
                <p className="text-xs text-[#78847F]">
                  {data.locations.districts
                    .filter((district) => district.provinceCode === province.code)
                    .map((district) => district.name)
                    .join(", ")}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function FinanceModule({
  data,
  filter,
  setFilter,
  busy,
  request,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
  busy: string | null;
  request: RequestFn;
}) {
  const query = filter.trim().toLowerCase();
  const payments = data.payments.filter((row) =>
    `${row.seekerPhone} ${row.listingTitle} ${row.gatewayReference ?? ""} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
  const billing = data.billingTransactions.filter((row) =>
    `${row.reference} ${row.seekerPhone ?? ""} ${row.productKey ?? ""} ${row.purpose} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
  const refunds = data.refunds.filter((row) =>
    `${row.requesterPhone} ${row.listingTitle ?? ""} ${row.reason} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
  const collected = data.payments
    .filter((row) => row.status === "completed")
    .reduce((sum, row) => sum + row.amountRwf, 0);
  const pendingCount = data.payments.filter(
    (row) => row.status === "pending",
  ).length;
  const failedCount = data.payments.filter(
    (row) => row.status === "failed",
  ).length;
  const refundQueue = data.refunds.filter(
    (row) => row.status === "pending",
  ).length;
  const billingCompleted = billing.filter((row) => row.status === "completed");
  const billingCollected = billingCompleted.reduce(
    (sum, row) => sum + row.amountRwf,
    0,
  );
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Finance & reconciliation"
        description="Monitor unlocks, reconcile failed payments and manage refunds."
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Collected", value: formatRwf(collected) },
          { label: "Pending", value: pendingCount },
          { label: "Failed", value: failedCount },
          { label: "Refund queue", value: refundQueue },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {payments.length} payments / {billing.length} billing / {refunds.length} refunds
        </p>
        <div className="flex flex-wrap gap-1.5">
          <ExportLink type="payments" label="Export payments CSV" />
          <ExportLink type="refunds" label="Export refunds CSV" />
        </div>
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel title="Unlock payments" description="Every contact unlock attempt.">
          <div className="max-h-96 overflow-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
                <tr>
                  <th className={thClass}>Listing</th>
                  <th className={thClass}>Method</th>
                  <th className={thClass + " text-right"}>Amount</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass + " text-right"}>Reconcile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F2]">
                {payments.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFBFA]">
                    <td className={tdClass}>
                      <p className="truncate font-black text-[#26332F]">
                        {row.listingTitle}
                      </p>
                      <p className="truncate text-xs text-[#9AA5A0]">
                        {row.seekerPhone}
                      </p>
                    </td>
                    <td className={tdClass}>
                      <p className="capitalize">{row.paymentMethod}</p>
                      <p className="truncate text-xs text-[#9AA5A0]">
                        {row.gatewayReference ?? "No reference"}
                      </p>
                    </td>
                    <td
                      className={
                        tdClass +
                        " whitespace-nowrap text-right font-semibold text-[#26332F]"
                      }
                    >
                      {formatRwf(row.amountRwf)}
                    </td>
                    <td className={tdClass}>
                      <Badge label={row.status} />
                    </td>
                    <td className={tdClass + " text-right"}>
                      <select
                        defaultValue={row.status}
                        disabled={busy !== null}
                        onChange={(event) =>
                          void request("payment_reconcile", {
                            unlockId: row.id,
                            status: event.target.value,
                          })
                        }
                        className="min-h-8 rounded-lg border border-[#E5EAE7] bg-white px-2 text-xs outline-none focus:border-[#087E73]"
                      >
                        <option value="pending">pending</option>
                        <option value="completed">completed</option>
                        <option value="failed">failed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {payments.length === 0 && <Empty text="No payments." />}
          </div>
        </Panel>
        <Panel
          title="Platform billing"
          description="Plan, service, promotion and credit payments from billing."
          className="xl:col-span-2"
        >
          <p className="mb-2 text-xs font-semibold text-[#78847F]">
            Completed: {billingCompleted.length} / {formatRwf(billingCollected)}
          </p>
          <div className="max-h-96 overflow-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
                <tr>
                  <th className={thClass}>Reference/date</th>
                  <th className={thClass}>Customer</th>
                  <th className={thClass}>Purpose/product</th>
                  <th className={thClass + " text-right"}>Amount</th>
                  <th className={thClass}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F2]">
                {billing.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFBFA]">
                    <td className={tdClass}>
                      <p className="truncate font-black text-[#26332F]">
                        {row.reference}
                      </p>
                      <p className="truncate text-xs text-[#9AA5A0]">
                        {row.paidAt ? formatDate(row.paidAt) : formatDate(row.createdAt)}
                      </p>
                    </td>
                    <td className={tdClass}>
                      <p className="truncate text-[#26332F]">
                        {row.seekerPhone ?? (row.organizationId ? row.organizationId.slice(0, 8) : "â€”")}
                      </p>
                    </td>
                    <td className={tdClass}>
                      <p className="truncate font-semibold text-[#26332F]">
                        {row.purpose}
                      </p>
                      <p className="truncate text-xs text-[#9AA5A0]">
                        {row.productKey ?? "No product"}
                      </p>
                    </td>
                    <td className={tdClass + " whitespace-nowrap text-right font-semibold text-[#26332F]"}>
                      {formatRwf(row.amountRwf)}
                    </td>
                    <td className={tdClass}>
                      <Badge label={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {billing.length === 0 && <Empty text="No billing transactions." />}
          </div>
        </Panel>
        <Panel
          title="Refund requests"
          description="Create, approve and settle refunds."
        >
          <form
            className="mb-3 grid gap-1.5 sm:grid-cols-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              await request("refund_create", {
                requesterPhone: form.get("requesterPhone"),
                amountRwf: Number(form.get("amountRwf")),
                reason: form.get("reason"),
              });
              (event.target as HTMLFormElement).reset();
            }}
          >
            <input
              name="requesterPhone"
              required
              placeholder="Requester phone"
              className={fieldClass}
            />
            <input
              name="amountRwf"
              type="number"
              min={1}
              required
              placeholder="Amount RWF"
              className={fieldClass}
            />
            <input
              name="reason"
              required
              placeholder="Refund reason"
              className={fieldClass + " sm:col-span-2"}
            />
            <button
              type="submit"
              disabled={busy !== null}
              className={primaryButton + " sm:col-span-2"}
            >
              Create refund request
            </button>
          </form>
          <div className="max-h-80 overflow-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
                <tr>
                  <th className={thClass}>Requester</th>
                  <th className={thClass + " text-right"}>Amount</th>
                  <th className={thClass}>Reason</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass + " text-right"}>Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F2]">
                {refunds.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFBFA]">
                    <td className={tdClass}>
                      <p className="truncate font-black text-[#26332F]">
                        {row.requesterPhone}
                      </p>
                      <p className="truncate text-xs text-[#9AA5A0]">
                        {row.listingTitle ?? "No listing"}
                      </p>
                    </td>
                    <td
                      className={
                        tdClass +
                        " whitespace-nowrap text-right font-semibold text-[#26332F]"
                      }
                    >
                      {formatRwf(row.amountRwf)}
                    </td>
                    <td className={tdClass}>
                      <p className="line-clamp-2 max-w-[180px]">{row.reason}</p>
                    </td>
                    <td className={tdClass}>
                      <Badge label={row.status} />
                    </td>
                    <td className={tdClass + " text-right"}>
                      <form
                        className="flex items-center justify-end gap-1.5"
                        onSubmit={async (event) => {
                          event.preventDefault();
                          const form = new FormData(event.currentTarget);
                          await request("refund_decide", {
                            refundId: row.id,
                            decision: form.get("decision"),
                            note: form.get("note"),
                          });
                        }}
                      >
                        <select name="decision" className={fieldClass}>
                          <option value="approved">Approve</option>
                          <option value="refunded">Mark refunded</option>
                          <option value="rejected">Reject</option>
                        </select>
                        <input
                          name="note"
                          placeholder="Note"
                          className={fieldClass + " w-24"}
                        />
                        <button
                          type="submit"
                          disabled={busy !== null}
                          className={primaryButton}
                        >
                          Save
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
                {refunds.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6">
                      <Empty text="No refund requests matched." />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function AnalyticsModule({ data }: { data: AdminData }) {
  const k = data.kpis;
  const occupancy = data.listings.length
    ? Math.round(
        (data.listings.filter((row) => row.status === "available").length /
          data.listings.length) *
          100,
      )
    : 0;
  const verificationRate = data.listings.length
    ? Math.round(
        (data.listings.filter((row) => row.propertyVerifiedAt).length /
          data.listings.length) *
          100,
      )
    : 0;
  return (
    <div className="space-y-4">
      <div className="border-b border-[#E5EAE7] pb-4">
        <h1 className="text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
          Platform analytics
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          Marketplace supply, demand, trust and revenue signals.
        </p>
      </div>
      <StatStrip
        items={[
          { label: "Available share", value: `${occupancy}%` },
          { label: "Property verified", value: `${verificationRate}%` },
          { label: "Revenue today", value: formatRwf(k.revenueToday) },
          { label: "Failed payments", value: k.failedPayments },
          { label: "Users", value: k.users },
          { label: "Landlords", value: k.landlords },
          { label: "Open reports", value: k.openReports },
          { label: "Open tickets", value: k.openTickets },
        ]}
      />
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel
          title="Demand by district"
          description="Search volume in the last 7 days."
        >
          <DemandTable rows={data.demand.districts} />
        </Panel>
        <Panel title="Demand by sector" description="Where seekers are looking.">
          <DemandTable rows={data.demand.sectors} />
        </Panel>
      </div>
      <Panel
        title="Supply snapshot"
        description="Newest listings with trust state."
      >
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
              <tr>
                <th className={thClass}>Property</th>
                <th className={thClass}>Area</th>
                <th className={thClass + " text-right"}>Rent</th>
                <th className={thClass}>Status</th>
                <th className={thClass + " text-right"}>Views</th>
                <th className={thClass}>Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F2]">
              {data.listings.slice(0, 15).map((row) => (
                <tr key={row.id} className="hover:bg-[#FAFBFA]">
                  <td className={tdClass + " font-black text-[#26332F]"}>
                    {row.title}
                  </td>
                  <td className={tdClass}>{row.neighborhood}</td>
                  <td className={tdClass + " whitespace-nowrap text-right"}>
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {formatRwf(row.rentRwf)}
                      <AccommodationBadge mode={row.accommodationMode} />
                    </div>
                  </td>
                  <td className={tdClass}>
                    <Badge label={row.status} />
                  </td>
                  <td className={tdClass + " text-right tabular-nums"}>
                    {row.viewCount}
                  </td>
                  <td className={tdClass}>
                    {row.propertyVerifiedAt ? (
                      <span className="font-semibold text-emerald-700">Yes</span>
                    ) : (
                      <span className="text-[#9AA5A0]">No</span>
                    )}
                  </td>
                </tr>
              ))}
              {data.listings.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6">
                    <Empty text="No listings yet." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function NotificationsModule({
  data,
  busy,
  request,
}: {
  data: AdminData;
  busy: string | null;
  request: RequestFn;
}) {
  const [send, setSend] = useState(false);
  const sent = data.announcements.filter((row) => row.status === "sent").length;
  const drafts = data.announcements.filter((row) => row.status === "draft").length;
  return (
    <div className="space-y-4">
      <div className="border-b border-[#E5EAE7] pb-4">
        <h1 className="text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
          Notifications & messaging
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          Broadcast announcements and manage reusable notification templates.
        </p>
      </div>
      <StatStrip
        items={[
          { label: "Announcements", value: data.announcements.length },
          { label: "Sent", value: sent },
          { label: "Drafts", value: drafts },
          { label: "Templates", value: data.templates.length },
        ]}
      />
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel
          title="Compose announcement"
          description="Draft or send a platform-wide message."
        >
          <form
            className="space-y-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const result = await request("announcement_save", {
                title: form.get("title"),
                body: form.get("body"),
                audience: form.get("audience"),
                channel: form.get("channel"),
                send,
              });
              if (result) {
                (event.target as HTMLFormElement).reset();
                setSend(false);
              }
            }}
          >
            <input
              name="title"
              required
              placeholder="Announcement title"
              className={fieldClass + " w-full"}
            />
            <textarea
              name="body"
              required
              placeholder="Message body"
              className={fieldClass + " min-h-24 w-full py-1.5"}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <select name="audience" className={fieldClass}>
                <option value="all">Everyone</option>
                <option value="renters">Renters</option>
                <option value="landlords">Landlords</option>
                <option value="staff">Staff</option>
              </select>
              <select name="channel" className={fieldClass}>
                <option value="in_app">In app</option>
                <option value="sms">SMS</option>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </div>
            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={busy !== null}
                onClick={() => setSend(false)}
                className={secondaryButton + " flex-1"}
              >
                Save draft
              </button>
              <button
                type="submit"
                disabled={busy !== null}
                onClick={() => setSend(true)}
                className={primaryButton + " flex-1"}
              >
                Send now
              </button>
            </div>
          </form>
        </Panel>
        <Panel title="Save template" description="Reusable message templates.">
          <form
            className="space-y-1.5"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              await request("template_save", {
                key: form.get("key"),
                name: form.get("name"),
                channel: form.get("channel"),
                subject: form.get("subject"),
                body: form.get("body"),
                isActive: true,
              });
              (event.target as HTMLFormElement).reset();
            }}
          >
            <div className="grid grid-cols-2 gap-1.5">
              <input
                name="key"
                required
                placeholder="Template key"
                className={fieldClass}
              />
              <input
                name="name"
                required
                placeholder="Template name"
                className={fieldClass}
              />
            </div>
            <select name="channel" className={fieldClass + " w-full"}>
              <option value="in_app">In app</option>
              <option value="sms">SMS</option>
              <option value="email">Email</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
            <input
              name="subject"
              placeholder="Subject (email)"
              className={fieldClass + " w-full"}
            />
            <textarea
              name="body"
              required
              placeholder="Body with placeholders"
              className={fieldClass + " min-h-20 w-full py-1.5"}
            />
            <button
              type="submit"
              disabled={busy !== null}
              className={primaryButton + " w-full"}
            >
              Save template
            </button>
          </form>
        </Panel>
      </div>
      <Panel
        title="Announcements"
        description="Broadcast history with delivery status."
      >
        <div className="max-h-72 overflow-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
              <tr>
                <th className={thClass}>Title</th>
                <th className={thClass}>Audience</th>
                <th className={thClass}>Channel</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Created</th>
                <th className={thClass}>Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F2]">
              {data.announcements.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAFBFA]">
                  <td className={tdClass + " font-black text-[#26332F]"}>
                    {row.title}
                  </td>
                  <td className={tdClass + " capitalize"}>{row.audience}</td>
                  <td className={tdClass + " capitalize"}>{row.channel}</td>
                  <td className={tdClass}>
                    <Badge label={row.status} />
                  </td>
                  <td className={tdClass + " whitespace-nowrap"}>
                    {formatDate(row.createdAt)}
                  </td>
                  <td className={tdClass + " whitespace-nowrap"}>
                    {row.sentAt ? formatDate(row.sentAt) : "-"}
                  </td>
                </tr>
              ))}
              {data.announcements.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6">
                    <Empty text="No announcements yet." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Templates" description="Reusable message templates.">
        <div className="max-h-72 overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
              <tr>
                <th className={thClass}>Name</th>
                <th className={thClass}>Key</th>
                <th className={thClass}>Channel</th>
                <th className={thClass}>Subject</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F2]">
              {data.templates.map((row) => (
                <tr key={row.key} className="hover:bg-[#FAFBFA]">
                  <td className={tdClass + " font-black text-[#26332F]"}>
                    {row.name}
                  </td>
                  <td className={tdClass + " font-mono text-xs"}>
                    {row.key}
                  </td>
                  <td className={tdClass + " capitalize"}>{row.channel}</td>
                  <td className={tdClass + " max-w-[200px] truncate"}>
                    {row.subject ?? "-"}
                  </td>
                  <td className={tdClass}>
                    <Badge label={row.isActive ? "active" : "disabled"} />
                  </td>
                </tr>
              ))}
              {data.templates.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6">
                    <Empty text="No templates yet." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel
        title="Recent notifications"
        description="Latest messages delivered to users."
      >
        <div className="max-h-72 overflow-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
              <tr>
                <th className={thClass}>Title</th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Phone</th>
                <th className={thClass}>Read</th>
                <th className={thClass}>Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F2]">
              {data.notifications.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAFBFA]">
                  <td className={tdClass + " font-semibold text-[#26332F]"}>
                    {row.title}
                  </td>
                  <td className={tdClass + " capitalize"}>{row.type}</td>
                  <td className={tdClass}>{row.phoneNumber ?? "-"}</td>
                  <td className={tdClass}>
                    {row.readAt ? (
                      <span className="font-semibold text-emerald-700">Yes</span>
                    ) : (
                      <span className="text-[#9AA5A0]">No</span>
                    )}
                  </td>
                  <td className={tdClass + " whitespace-nowrap"}>
                    {formatDate(row.createdAt)}
                  </td>
                </tr>
              ))}
              {data.notifications.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6">
                    <Empty text="No notifications delivered yet." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function PricingModule({
  data,
  busy,
  request,
  can,
}: {
  data: AdminData;
  busy: string | null;
  request: RequestFn;
  can: (permission: string) => boolean;
}) {
  const disabled = !can("settings.configure") || busy !== null;
  return (
    <div className="space-y-4">
      <div className="border-b border-[#E5EAE7] pb-4">
        <h1 className="text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
          Pricing &amp; catalog
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          Edit catalogue prices and availability. Price changes are kept in
          history.
        </p>
      </div>
      <Panel
        title="Products"
        description="Existing catalog products available to the platform."
      >
        {data.pricingProducts.length === 0 ? (
          <Empty text="No pricing products available." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
                <tr>
                  <th className={thClass}>Product</th>
                  <th className={thClass}>Category</th>
                  <th className={thClass + " text-right"}>Current price</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass + " text-right"}>Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F2]">
                {data.pricingProducts.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFBFA]">
                    <td className={tdClass}>
                      <p className="truncate font-black text-[#26332F]">
                        {row.name}
                      </p>
                      <p className="truncate text-xs text-[#9AA5A0]">
                        {row.key}
                      </p>
                    </td>
                    <td className={tdClass}>{row.category}</td>
                    <td
                      className={
                        tdClass +
                        " whitespace-nowrap text-right font-semibold text-[#26332F]"
                      }
                    >
                      {formatRwf(row.unitAmountMinor)}
                    </td>
                    <td className={tdClass}>
                      <Badge label={row.active ? "active" : "inactive"} />
                    </td>
                    <td className={tdClass + " text-right"}>
                      <form
                        className="flex items-center justify-end gap-1.5"
                        onSubmit={async (event) => {
                          event.preventDefault();
                          const form = new FormData(event.currentTarget);
                          await request(
                            "pricing_product_save",
                            {
                              id: row.id,
                              unitAmountMinor: Number(
                                form.get("unitAmountMinor"),
                              ),
                              active: form.get("active") === "on",
                            },
                            `pricing-${row.key}`,
                          );
                        }}
                      >
                        <input
                          name="unitAmountMinor"
                          type="number"
                          min={0}
                          step={1}
                          defaultValue={row.unitAmountMinor}
                          disabled={disabled}
                          className={fieldClass + " w-28"}
                        />
                        <label className="flex items-center gap-1 text-xs font-semibold text-[#5C6964]">
                          <input
                            name="active"
                            type="checkbox"
                            defaultChecked={row.active}
                            disabled={disabled}
                          />
                          Active
                        </label>
                        <button
                          type="submit"
                          disabled={disabled}
                          className={primaryButton}
                        >
                          Save
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

function SettingsModule({
  data,
  busy,
  request,
}: {
  data: AdminData;
  busy: string | null;
  request: RequestFn;
}) {
  const categories = new Set(data.settings.map((row) => row.category)).size;
  const enabledFlags = data.flags.filter((row) => row.enabled).length;
  return (
    <div className="space-y-4">
      <div className="border-b border-[#E5EAE7] pb-4">
        <h1 className="text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
          Platform settings
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          National configuration, fee rules and rollout controls.
        </p>
      </div>
      <StatStrip
        items={[
          { label: "Settings", value: data.settings.length },
          { label: "Categories", value: categories },
          { label: "Feature flags", value: data.flags.length },
          { label: "Enabled flags", value: enabledFlags },
        ]}
      />
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel
          title="Configuration"
          description="Stored key/value settings used by the platform."
        >
          {data.settings.length === 0 ? (
            <Empty text="No settings stored yet." />
          ) : (
            <div className="space-y-2">
              {data.settings.map((row) => (
                <form
                  key={row.key}
                  className="rounded-xl border border-[#E5EAE7] p-2.5"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    await request(
                      "settings_save",
                      {
                        settings: [
                          {
                            key: row.key,
                            value: form.get("value"),
                            description: row.description,
                            category: row.category,
                          },
                        ],
                      },
                      `setting-${row.key}`,
                    );
                  }}
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
                    {row.category} / {row.key}
                  </p>
                  {row.description && (
                    <p className="text-xs text-[#78847F]">
                      {row.description}
                    </p>
                  )}
                  <div className="mt-1 flex gap-1.5">
                    <input
                      name="value"
                      defaultValue={row.value}
                      className={fieldClass + " flex-1"}
                    />
                    <button
                      type="submit"
                      disabled={busy !== null}
                      className={secondaryButton}
                    >
                      Save
                    </button>
                  </div>
                </form>
              ))}
            </div>
          )}
          <form
            className="mt-3 grid gap-1.5 border-t border-[#F1F4F2] pt-3 sm:grid-cols-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              await request("settings_save", {
                settings: [
                  {
                    key: form.get("key"),
                    value: form.get("value"),
                    description: form.get("description"),
                    category: form.get("category"),
                  },
                ],
              });
              (event.target as HTMLFormElement).reset();
            }}
          >
            <input
              name="key"
              required
              placeholder="New setting key"
              className={fieldClass}
            />
            <input
              name="value"
              required
              placeholder="Value"
              className={fieldClass}
            />
            <input
              name="description"
              placeholder="Description"
              className={fieldClass}
            />
            <input
              name="category"
              defaultValue="general"
              className={fieldClass}
            />
            <button
              type="submit"
              disabled={busy !== null}
              className={primaryButton + " sm:col-span-2"}
            >
              Add setting
            </button>
          </form>
        </Panel>
        <Panel
          title="Feature flags"
          description="Enable features gradually by rollout percentage."
        >
          <div className="space-y-2">
            {data.flags.map((row) => (
              <form
                key={row.key}
                className="rounded-xl border border-[#E5EAE7] p-2.5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  await request(
                    "feature_flag_save",
                    {
                      key: row.key,
                      name: row.name,
                      description: row.description,
                      enabled: form.get("enabled") === "on",
                      rolloutPct: Number(form.get("rolloutPct")),
                    },
                    `flag-${row.key}`,
                  );
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-[#26332F]">
                      {row.name}
                    </p>
                    <p className="truncate font-mono text-xs text-[#9AA5A0]">
                      {row.key}
                    </p>
                  </div>
                  <Badge label={row.enabled ? "active" : "disabled"} />
                </div>
                {row.description && (
                  <p className="text-xs text-[#78847F]">
                    {row.description}
                  </p>
                )}
                <div className="mt-1 flex items-center gap-1.5">
                  <label className="flex items-center gap-1 text-xs font-bold text-[#5C6964]">
                    <input
                      type="checkbox"
                      name="enabled"
                      defaultChecked={row.enabled}
                    />{" "}
                    Enabled
                  </label>
                  <input
                    name="rolloutPct"
                    type="number"
                    min={0}
                    max={100}
                    defaultValue={row.rolloutPct}
                    className={fieldClass + " w-20"}
                  />
                  <span className="text-xs text-[#9AA5A0]">% rollout</span>
                  <button
                    type="submit"
                    disabled={busy !== null}
                    className={secondaryButton + " ml-auto"}
                  >
                    Save
                  </button>
                </div>
              </form>
            ))}
            {data.flags.length === 0 && <Empty text="No feature flags yet." />}
          </div>
          <form
            className="mt-3 grid gap-1.5 border-t border-[#F1F4F2] pt-3 sm:grid-cols-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              await request("feature_flag_save", {
                key: form.get("key"),
                name: form.get("name"),
                description: form.get("description"),
                enabled: form.get("enabled") === "on",
                rolloutPct: Number(form.get("rolloutPct") ?? 100),
              });
              (event.target as HTMLFormElement).reset();
            }}
          >
            <input
              name="key"
              required
              placeholder="Flag key"
              className={fieldClass}
            />
            <input
              name="name"
              required
              placeholder="Flag name"
              className={fieldClass}
            />
            <input
              name="description"
              placeholder="Description"
              className={fieldClass}
            />
            <input
              name="rolloutPct"
              type="number"
              min={0}
              max={100}
              defaultValue={100}
              className={fieldClass}
            />
            <label className="flex items-center gap-1 text-xs font-bold text-[#5C6964]">
              <input type="checkbox" name="enabled" /> Enabled
            </label>
            <button
              type="submit"
              disabled={busy !== null}
              className={primaryButton}
            >
              Add flag
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

function HealthModule({
  data,
  busy,
  request,
}: {
  data: AdminData;
  busy: string | null;
  request: RequestFn;
}) {
  const open = data.incidents.filter((row) => row.status !== "resolved").length;
  const critical = data.incidents.filter((row) => row.severity === "critical" && row.status !== "resolved").length;
  const resolved = data.incidents.filter((row) => row.status === "resolved").length;
  const errors = data.systemErrors ?? [];
  const copyPrompt = async (row: (typeof errors)[number]) => {
    const prompt = `Fix this HomeLinka system issue safely.
Issue: ${row.title}
Category: ${row.category}
Severity: ${row.severity}
What happened: ${row.whatHappened}
Why it happened: ${row.whyItHappened}
Where it happened: ${row.whereItHappened}
How to resolve: ${row.howToResolve}
Technical details: ${JSON.stringify(row.technicalDetails ?? {}, null, 2)}
Do not break existing working modules. Preserve authentication and database flows. Add regression checks after fixing.`;
    await navigator.clipboard?.writeText(prompt);
  };
  return (
    <div className="space-y-4">
      <div className="border-b border-[#E5EAE7] pb-4">
        <h1 className="text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">System Health & Control Diagnostics</h1>
        <p className="mt-0.5 text-xs text-[#78847F]">Monitor system errors, admin control failures, and user friction in plain language.</p>
      </div>
      <StatStrip
        items={[
          { label: "System status", value: data.systemErrorSummary?.status ?? "healthy" },
          { label: "Active issues", value: data.systemErrorSummary?.activeIssues ?? 0 },
          { label: "Admin control errors", value: data.systemErrorSummary?.adminControlErrors ?? 0 },
          { label: "User friction", value: data.systemErrorSummary?.userFriction ?? 0 },
          { label: "Affected users 24h", value: data.systemErrorSummary?.affectedUsers24h ?? 0 },
          { label: "Manual incidents", value: open },
          { label: "Critical incidents", value: critical },
          { label: "Resolved incidents", value: resolved },
        ]}
      />
      <Panel title="Error Intelligence Feed" description="Auto-captured issues. Mark fixed only after verification.">
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr>
                {["Issue", "Where", "Severity", "Occurrences", "Last seen", "Status", "Action"].map((h) => (
                  <th key={h} className="sticky top-0 border-b border-[#E5EAE7] bg-white px-2 py-1.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#78847F]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {errors.map((row) => (
                <tr key={row.id} className="border-b border-[#EEF3F1] align-top hover:bg-[#FAFCFB]">
                  <td className="px-2 py-2">
                    <p className="text-xs font-bold text-[#26332F]">{row.title}{row.wasRegression ? " (Regression)" : ""}</p>
                    <p className="mt-0.5 max-w-[320px] text-[10px] leading-4 text-[#78847F]">{row.whatHappened}</p>
                    <p className="mt-1 text-[10px] text-[#4A5A56]"><span className="font-semibold">Fix:</span> {row.howToResolve}</p>
                  </td>
                  <td className="px-2 py-2 text-[11px] text-[#4A5A56]">{row.whereItHappened}<div className="mt-0.5 text-[10px] text-[#78847F]">{row.actorType} · {row.category.replaceAll("_", " ")}</div></td>
                  <td className="px-2 py-2"><Badge label={row.severity} /></td>
                  <td className="px-2 py-2 text-[11px] text-[#4A5A56]">{row.occurrenceCount} / {row.affectedUsersCount} users</td>
                  <td className="px-2 py-2 text-[10px] text-[#78847F]">{formatDate(row.lastSeenAt)}</td>
                  <td className="px-2 py-2"><Badge label={row.status} /></td>
                  <td className="px-2 py-2">
                    <div className="flex flex-wrap gap-1">
                      <button type="button" className={secondaryButton} disabled={busy !== null} onClick={() => void copyPrompt(row)}>Copy fix prompt</button>
                      <select className={fieldClass} defaultValue={row.status} onChange={(e) => void request("system_error_set_status", { id: row.id, status: e.target.value })}>
                        <option value="open">Open</option>
                        <option value="investigating">Investigating</option>
                        <option value="resolved">Resolved</option>
                        <option value="ignored">Ignored</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
              {errors.length === 0 ? <tr><td colSpan={7} className="px-2 py-8 text-center text-xs text-[#78847F]">No system errors captured.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className="grid gap-3 lg:grid-cols-[340px_1fr]">
        <Panel title="Report incident" description="Record an outage or degraded service.">
          <form className="space-y-1.5" onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            await request("incident_save", { title: form.get("title"), description: form.get("description"), severity: form.get("severity"), status: form.get("status"), affectedArea: form.get("affectedArea"), staffId: form.get("staffId") });
            (event.target as HTMLFormElement).reset();
          }}>
            <input name="title" required placeholder="Incident title" className={fieldClass + " w-full"} />
            <textarea name="description" required placeholder="What happened?" className={fieldClass + " min-h-20 w-full py-1.5"} />
            <div className="grid grid-cols-2 gap-1.5">
              <select name="severity" className={fieldClass}><option value="minor">Minor</option><option value="major">Major</option><option value="critical">Critical</option></select>
              <select name="status" className={fieldClass}><option value="open">Open</option><option value="investigating">Investigating</option><option value="monitoring">Monitoring</option><option value="resolved">Resolved</option></select>
            </div>
            <input name="affectedArea" placeholder="Affected area" className={fieldClass + " w-full"} />
            <select name="staffId" className={fieldClass + " w-full"}><option value="">Unassigned</option>{data.staffOptions.map((member) => (<option key={member.id} value={member.id}>{member.name}</option>))}</select>
            <button type="submit" disabled={busy !== null} className={primaryButton + " w-full"}>Save incident</button>
          </form>
        </Panel>
        <Panel title="Incident log" description="Update severity and status as services recover.">
          <div className="max-h-[24rem] overflow-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
                <tr>
                  <th className={thClass}>Incident</th><th className={thClass}>Severity</th><th className={thClass}>Status</th><th className={thClass}>Area</th><th className={thClass}>Assignee</th><th className={thClass}>Reported</th><th className={thClass + " text-right"}>Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F2]">
                {data.incidents.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFBFA]">
                    <td className={tdClass}><p className="font-black text-[#26332F]">{row.title}</p><p className="line-clamp-2 max-w-[240px] text-xs text-[#9AA5A0]">{row.description}</p></td>
                    <td className={tdClass}><Badge label={row.severity} /></td>
                    <td className={tdClass}><Badge label={row.status} /></td>
                    <td className={tdClass + " whitespace-nowrap"}>{row.affectedArea ?? "Platform wide"}</td>
                    <td className={tdClass + " whitespace-nowrap"}>{row.assignedName ?? "Unassigned"}</td>
                    <td className={tdClass + " whitespace-nowrap text-xs"}>{formatDate(row.createdAt)}</td>
                    <td className={tdClass}>
                      <form className="flex items-center justify-end gap-1" onSubmit={async (event) => {
                        event.preventDefault();
                        const form = new FormData(event.currentTarget);
                        await request("incident_save", { incidentId: row.id, title: row.title, description: row.description, severity: form.get("severity"), status: form.get("status"), affectedArea: row.affectedArea }, `incident-${row.id}`);
                      }}>
                        <select name="severity" defaultValue={row.severity} aria-label="Severity" className={fieldClass + " w-24"}><option value="minor">Minor</option><option value="major">Major</option><option value="critical">Critical</option></select>
                        <select name="status" defaultValue={row.status} aria-label="Status" className={fieldClass + " w-28"}><option value="open">Open</option><option value="investigating">Investigating</option><option value="monitoring">Monitoring</option><option value="resolved">Resolved</option></select>
                        <button type="submit" disabled={busy !== null} className={secondaryButton}>Save</button>
                      </form>
                    </td>
                  </tr>
                ))}
                {data.incidents.length === 0 && (<tr><td colSpan={7} className="px-3 py-6"><Empty text="No incidents recorded." /></td></tr>)}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function AuditModule({
  data,
  filter,
  setFilter,
}: {
  data: AdminData;
  filter: string;
  setFilter: (value: string) => void;
}) {
  const query = filter.trim().toLowerCase();
  const rows = data.audit.filter((row) =>
    `${row.actor} ${row.actorRole ?? ""} ${row.action} ${row.entityType} ${row.entityId ?? ""} ${row.result} ${row.reason ?? ""}`
      .toLowerCase()
      .includes(query),
  );
  const today = formatDay(data.generatedAt);
  const todayCount = data.audit.filter(
    (row) => formatDay(row.createdAt) === today,
  ).length;
  const actors = new Set(data.audit.map((row) => row.actor)).size;
  const entityTypes = new Set(data.audit.map((row) => row.entityType)).size;
  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Audit logs"
        description="Immutable record of administrative actions and decisions."
        filter={filter}
        setFilter={setFilter}
      />
      <StatStrip
        items={[
          { label: "Entries", value: data.audit.length },
          { label: "Today", value: todayCount },
          { label: "Actors", value: actors },
          { label: "Entity types", value: entityTypes },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#9AA5A0]">
          Showing {rows.length} of {data.audit.length}
        </p>
        <ExportLink type="audit" label="Export audit CSV" />
      </div>
      <div className="overflow-hidden rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
        <div className="max-h-[34rem] overflow-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E5EAE7] bg-[#FAFBFA]">
              <tr>
                <th className={thClass}>When</th>
                <th className={thClass}>Actor</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Entity</th>
                <th className={thClass}>Result</th>
                <th className={thClass}>Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F2]">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAFBFA]">
                  <td className={tdClass + " whitespace-nowrap text-xs"}>
                    {formatDate(row.createdAt)}
                  </td>
                  <td className={tdClass}>
                    <p className="font-semibold text-[#26332F]">{row.actor}</p>
                    {row.actorRole && (
                      <p className="text-xs capitalize text-[#9AA5A0]">
                        {row.actorRole}
                      </p>
                    )}
                  </td>
                  <td className={tdClass + " whitespace-nowrap font-mono text-xs"}>
                    {row.action}
                  </td>
                  <td className={tdClass}>
                    <p className="font-semibold text-[#5C6964]">
                      {row.entityType}
                    </p>
                    {row.entityId && (
                      <p className="truncate font-mono text-xs text-[#9AA5A0]">
                        {row.entityId}
                      </p>
                    )}
                  </td>
                  <td className={tdClass}>
                    <Badge label={row.result} />
                  </td>
                  <td
                    className={tdClass + " max-w-[240px] truncate text-[#78847F]"}
                    title={row.reason ?? undefined}
                  >
                    {row.reason ?? "-"}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6">
                    <Empty text="No audit entries matched your filter." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SecurityModule({
  data,
  busy,
  request,
  mfaSetup,
  setMfaSetup,
  setNotice,
}: {
  data: AdminData;
  busy: string | null;
  request: RequestFn;
  mfaSetup: { secret: string; otpauthUrl: string } | null;
  setMfaSetup: (value: { secret: string; otpauthUrl: string } | null) => void;
  setNotice: (value: string | null) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-black text-[#26332F]">My security</h2>
        <p className="text-xs text-[#78847F]">
          Protect your administrative account with MFA and a strong password.
        </p>
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel title="Account" description="Current administrative session.">
          <div className="space-y-1.5">
            <InfoRow label="Name" value={data.member.name} />
            <InfoRow label="Role" value={data.member.role} />
            <InfoRow label="Level" value={data.member.adminLevel} />
            <InfoRow label="MFA" value={data.member.mfaEnabled ? "Enabled" : "Not enabled"} />
            <InfoRow label="Owner" value={data.member.isBootstrap ? "Bootstrap owner" : "Staff account"} />
          </div>
        </Panel>
        <Panel title="Multi-factor authentication" description="Add a TOTP authenticator app.">
          {data.member.isBootstrap ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
              The bootstrap owner uses the environment MFA secret. Manage it in
              the server environment before production.
            </p>
          ) : data.member.mfaEnabled ? (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              MFA is enabled on this account.
            </p>
          ) : mfaSetup ? (
            <div className="space-y-2">
              <p className="text-xs text-[#5C6964]">
                Add this secret to your authenticator app, then verify with a
                generated code.
              </p>
              <p className="break-all rounded-lg bg-[#F7F8F7] px-2 py-1 font-mono text-xs text-[#26332F]">
                {mfaSetup.secret}
              </p>
              <p className="break-all text-xs text-[#78847F]">{mfaSetup.otpauthUrl}</p>
              <form
                className="flex gap-1.5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const result = await request("mfa_enable", { code: form.get("code") });
                  if (result) {
                    setMfaSetup(null);
                    setNotice("MFA enabled.");
                  }
                }}
              >
                <input name="code" required placeholder="6-digit code" className={fieldClass + " flex-1"} />
                <button type="submit" disabled={busy !== null} className={primaryButton}>
                  Enable
                </button>
              </form>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                const result = await request("mfa_begin", {});
                if (result?.secret && result?.otpauthUrl) {
                  setMfaSetup({
                    secret: String(result.secret),
                    otpauthUrl: String(result.otpauthUrl),
                  });
                }
              }}
              className={primaryButton}
            >
              Start MFA setup
            </button>
          )}
        </Panel>
      </div>
      <Panel title="Change password" description="Use at least 10 characters.">
        <form
          className="grid gap-1.5 sm:grid-cols-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const result = await request("staff_change_password", {
              currentPassword: form.get("currentPassword"),
              newPassword: form.get("newPassword"),
            });
            if (result) {
              (event.target as HTMLFormElement).reset();
              setNotice("Password changed.");
            }
          }}
        >
          <input name="currentPassword" type="password" required placeholder="Current password" className={fieldClass} />
          <input name="newPassword" type="password" required minLength={10} placeholder="New password" className={fieldClass} />
          <button type="submit" disabled={busy !== null} className={primaryButton}>
            Change password
          </button>
        </form>
      </Panel>
    </div>
  );
}








