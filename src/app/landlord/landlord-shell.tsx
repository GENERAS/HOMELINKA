"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

type IconName =
  | "overview"
  | "properties"
  | "add"
  | "performance"
  | "unlocks"
  | "team"
  | "verification"
  | "notifications"
  | "support"
  | "organization"
  | "settings"
  | "security"
  | "trust"
  | "terms"
  | "menu"
  | "close"
  | "external";

function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: IconName;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    properties: (
      <>
        <path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16" />
        <path d="M15 9h4a1 1 0 0 1 1 1v11" />
        <path d="M2 21h20" />
        <path d="M8 8h3M8 12h3M8 16h3M18 13h.01M18 17h.01" />
      </>
    ),
    performance: (
      <>
        <path d="M3 3v18h18" />
        <path d="m7 15 3-3 3 2 4-6" />
      </>
    ),
    unlocks: (
      <>
        <rect x="4" y="10" width="16" height="10" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 7.4-2" />
        <path d="M12 14v2" />
      </>
    ),
    team: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20a6 6 0 0 1 12 0" />
        <path d="M16 6a3 3 0 0 1 0 6" />
        <path d="M18 20a5 5 0 0 0-3-4.6" />
      </>
    ),
    verification: (
      <>
        <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    notifications: (
      <>
        <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z" />
        <path d="M9.5 20a2.5 2.5 0 0 0 5 0" />
      </>
    ),
    support: (
      <>
        <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
        <rect x="3" y="14" width="4" height="6" rx="1.5" />
        <rect x="17" y="14" width="4" height="6" rx="1.5" />
        <path d="M19 20a3 3 0 0 1-3 3h-2" />
      </>
    ),
    trust: (
      <path d="M12 3l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.2l5-.7L12 3Z" />
    ),
    organization: (
      <>
        <path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16" />
        <path d="M15 9h4a1 1 0 0 1 1 1v11" />
        <path d="M2 21h20" />
        <path d="M8 8h3M8 12h3M8 16h3" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
      </>
    ),
    security: (
      <>
        <rect x="4" y="10" width="16" height="10" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        <path d="M12 14v2" />
      </>
    ),
    terms: (
      <>
        <path d="M7 3h7l4 4v14H7z" />
        <path d="M14 3v4h4" />
        <path d="M10 12h5M10 16h5" />
      </>
    ),
    add: <path d="M12 5v14M5 12h14" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    external: (
      <>
        <path d="M14 4h6v6" />
        <path d="M20 4 10 14" />
        <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
      </>
    ),
  };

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
      {paths[name]}
    </svg>
  );
}

type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  exact?: boolean;
  exclude?: string[];
  unread?: boolean;
};

const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { href: "/landlord", label: "Overview", icon: "overview", exact: true },
      {
        href: "/landlord/properties",
        label: "My Properties",
        icon: "properties",
        exclude: ["/landlord/properties/new"],
      },
      {
        href: "/landlord/properties/new",
        label: "Add Property",
        icon: "add",
        exact: true,
      },
      {
        href: "/landlord/analytics",
        label: "Performance",
        icon: "performance",
      },
      { href: "/landlord/unlocks", label: "Contact Unlocks", icon: "unlocks" },
      { href: "/landlord/billing", label: "Plans & Services", icon: "settings" },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/landlord/team", label: "My Team", icon: "team" },
      {
        href: "/landlord/verification",
        label: "Verification",
        icon: "verification",
      },
      {
        href: "/landlord/notifications",
        label: "Notifications",
        icon: "notifications",
        unread: true,
      },
      { href: "/landlord/support", label: "Support Center", icon: "support" },
    ],
  },
  {
    label: "Account",
    items: [
      {
        href: "/landlord/organization",
        label: "Organization Profile",
        icon: "organization",
      },
      { href: "/landlord/settings", label: "Settings", icon: "settings" },
      { href: "/landlord/security", label: "Security", icon: "security" },
    ],
  },
];

function isActive(pathname: string, item: NavItem) {
  if (
    item.exclude?.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
  ) {
    return false;
  }
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavList({
  pathname,
  unread,
  onNavigate,
}: {
  pathname: string;
  unread: number;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Landlord workspace">
      {NAV.map((group) => (
        <div key={group.label}>
          <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={
                      "flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-semibold transition-colors " +
                      (active
                        ? "bg-[#E8F5F2] text-[#05584F]"
                        : "text-[#5C6964] hover:bg-[#F7F8F7] hover:text-[#26332F]")
                    }
                  >
                    <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {item.unread && unread > 0 && (
                      <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#F06B56] px-1 text-[10px] font-bold text-white">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/landlord" className="flex items-center gap-2">
      <Image
        src="/homelinka-logo.png"
        alt="HomeLinka"
        width={465}
        height={112}
        className="h-7 w-auto"
      />
      <span className="sr-only">HomeLinka landlord workspace</span>
    </Link>
  );
}

export function LandlordShell({
  children,
  organizationName,
  userName,
  isRepresentative,
  unread,
}: {
  children: ReactNode;
  organizationName: string | null;
  userName: string | null;
  isRepresentative: boolean;
  unread: number;
}) {
  const pathname = usePathname() ?? "/landlord";
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  if (
    pathname.startsWith("/landlord/onboarding") ||
    pathname.startsWith("/landlord/invite")
  ) {
    return <>{children}</>;
  }

  const initial = (userName?.trim()?.[0] ?? "L").toUpperCase();

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8F7] md:flex-row">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#E5EAE7] bg-white md:flex">
        <div className="flex h-16 items-center border-b border-[#F1F4F2] px-4">
          <Brand />
        </div>
        <div className="border-b border-[#F1F4F2] px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
            Landlord
          </p>
          <p className="truncate text-sm font-black text-[#26332F]">
            {organizationName ?? "Your portfolio"}
          </p>
          <Link
            href="/landlord/properties/new"
            className="mt-2 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
          >
            <Icon name="add" className="h-3.5 w-3.5" />
            Add property
          </Link>
        </div>
        <NavList pathname={pathname} unread={unread} />
        <div className="border-t border-[#F1F4F2] p-3">
          <div className="flex items-center gap-2 px-1 py-1">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E8F5F2] text-xs font-black text-[#05584F]">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#26332F]">
                {userName ?? "Landlord"}
              </p>
              <p className="text-[10px] text-[#9AA5A0]">
                {isRepresentative ? "Representative" : "Owner"}
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="mt-1 flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-[#78847F] hover:bg-[#F7F8F7] hover:text-[#26332F]"
          >
            <Icon name="external" className="h-3.5 w-3.5" />
            View public site
          </Link>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[#E5EAE7] bg-white/95 px-3 backdrop-blur md:hidden">
        <button
          type="button"
          onClick={() => setOpenPath(pathname)}
          aria-label="Open menu"
          className="grid h-9 w-9 place-items-center rounded-lg text-[#26332F] hover:bg-[#F7F8F7]"
        >
          <Icon name="menu" className="h-5 w-5" />
        </button>
        <Brand />
        <div className="flex items-center gap-1">
          <Link
            href="/landlord/notifications"
            aria-label={
              unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
            }
            className="relative grid h-9 w-9 place-items-center rounded-lg text-[#26332F] hover:bg-[#F7F8F7]"
          >
            <Icon name="notifications" className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F06B56]" />
            )}
          </Link>
          <Link
            href="/landlord/properties/new"
            className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#087E73] px-2.5 text-xs font-bold text-white"
          >
            <Icon name="add" className="h-3.5 w-3.5" />
            Add
          </Link>
        </div>
      </header>

      <div className="min-w-0 flex-1">{children}</div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpenPath(null)}
            className="absolute inset-0 bg-[#26332F]/40"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-[#F1F4F2] px-4">
              <Brand />
              <button
                type="button"
                onClick={() => setOpenPath(null)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-lg text-[#26332F] hover:bg-[#F7F8F7]"
              >
                <Icon name="close" className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-[#F1F4F2] px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
                Landlord
              </p>
              <p className="truncate text-sm font-black text-[#26332F]">
                {organizationName ?? "Your portfolio"}
              </p>
            </div>
            <NavList
              pathname={pathname}
              unread={unread}
              onNavigate={() => setOpenPath(null)}
            />
            <div className="border-t border-[#F1F4F2] p-3">
              <div className="flex items-center gap-2 px-1 py-1">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E8F5F2] text-xs font-black text-[#05584F]">
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#26332F]">
                    {userName ?? "Landlord"}
                  </p>
                  <p className="text-[10px] text-[#9AA5A0]">
                    {isRepresentative ? "Representative" : "Owner"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

