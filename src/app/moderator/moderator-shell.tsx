"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

type IconName =
  | "overview"
  | "queue"
  | "report"
  | "approved"
  | "correction"
  | "rejected"
  | "duplicate"
  | "suspicious"
  | "assignment"
  | "history"
  | "guidelines"
  | "profile"
  | "bell"
  | "preferences"
  | "shield"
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
    queue: (
      <>
        <path d="M4 6h16M4 12h16M4 18h10" />
        <circle cx="19" cy="18" r="2" />
      </>
    ),
    report: (
      <>
        <path d="M5 21V4" />
        <path d="M5 4h11l-2 4 2 4H5" />
      </>
    ),
    approved: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    correction: (
      <>
        <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
        <path d="m13.5 6.5 4 4" />
      </>
    ),
    rejected: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m9 9 6 6M15 9l-6 6" />
      </>
    ),
    duplicate: (
      <>
        <rect x="8" y="8" width="11" height="11" rx="2" />
        <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
      </>
    ),
    suspicious: (
      <>
        <path d="M12 3 2.8 20h18.4L12 3Z" />
        <path d="M12 9v5M12 17.5v.5" />
      </>
    ),
    assignment: (
      <>
        <circle cx="12" cy="7" r="3.5" />
        <path d="M5 21a7 7 0 0 1 14 0" />
        <path d="m9 15 2 2 4-4" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7" />
        <path d="M3 4v5h5" />
        <path d="M12 8v4l3 2" />
      </>
    ),
    guidelines: (
      <>
        <path d="M7 3h10a1 1 0 0 1 1 1v17H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M8 8h6M8 12h6M8 16h4" />
      </>
    ),
    profile: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    bell: (
      <>
        <path d="M6 8a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
        <path d="M10 20h4" />
      </>
    ),
    preferences: (
      <>
        <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="8" cy="17" r="2" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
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
  count?: number;
};

const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: "Moderation",
    items: [
      { href: "/moderator", label: "Overview", icon: "overview", exact: true },
      { href: "/moderator/queue", label: "Review Queue", icon: "queue" },
      { href: "/moderator/reports", label: "Reported Listings", icon: "report" },
    ],
  },
  {
    label: "Listing outcomes",
    items: [
      { href: "/moderator/approved", label: "Approved Listings", icon: "approved" },
      {
        href: "/moderator/corrections",
        label: "Needs Correction",
        icon: "correction",
      },
      { href: "/moderator/rejected", label: "Rejected Listings", icon: "rejected" },
      {
        href: "/moderator/duplicates",
        label: "Duplicate Detection",
        icon: "duplicate",
      },
      {
        href: "/moderator/suspicious",
        label: "Suspicious Listings",
        icon: "suspicious",
      },
    ],
  },
  {
    label: "My work",
    items: [
      {
        href: "/moderator/assignments",
        label: "My Assignments",
        icon: "assignment",
      },
      { href: "/moderator/history", label: "Decision History", icon: "history" },
      { href: "/moderator/notifications", label: "Notifications", icon: "bell" },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/moderator/guidelines", label: "Reviewer Guidelines", icon: "guidelines" },
      { href: "/moderator/profile", label: "Profile & Access", icon: "profile" },
      { href: "/moderator/preferences", label: "Preferences", icon: "preferences" },
    ],
  },
];

const MOBILE_NAV: NavItem[] = [
  { href: "/moderator", label: "Overview", icon: "overview", exact: true },
  { href: "/moderator/queue", label: "Queue", icon: "queue" },
  { href: "/moderator/reports", label: "Reports", icon: "report" },
  { href: "/moderator/history", label: "History", icon: "history" },
  { href: "/moderator/profile", label: "Profile", icon: "profile" },
];

function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavList({
  pathname,
  queueCount,
  reportCount,
  assignedCount,
  onNavigate,
}: {
  pathname: string;
  queueCount: number;
  reportCount: number;
  assignedCount: number;
  onNavigate?: () => void;
}) {
  return (
    <nav
      className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      aria-label="Moderator workspace"
    >
      {NAV.map((group) => (
        <div key={group.label}>
          <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              const count =
                item.href === "/moderator/queue"
                  ? queueCount
                  : item.href === "/moderator/reports"
                    ? reportCount
                    : item.href === "/moderator/assignments"
                      ? assignedCount
                      : 0;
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
                    {count > 0 && (
                      <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#F06B56] px-1 text-[10px] font-bold text-white">
                        {count > 99 ? "99+" : count}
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
    <Link href="/moderator" className="flex items-center gap-2">
      <Image
        src="/homelinka-logo.png"
        alt="HomeLinka"
        width={465}
        height={112}
        className="h-7 w-auto"
      />
      <span className="sr-only">HomeLinka moderator dashboard</span>
    </Link>
  );
}

function ProfileBlock({
  name,
  roleLabel,
  department,
  onSignOut,
}: {
  name: string;
  roleLabel: string;
  department: string | null;
  onSignOut: () => void;
}) {
  const initial = (name.trim()[0] ?? "M").toUpperCase();
  return (
    <div className="border-t border-[#F1F4F2] p-3">
      <Link
        href="/moderator/profile"
        className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-[#F7F8F7]"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E8F5F2] text-xs font-black text-[#05584F]">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-[#26332F]">{name}</p>
          <p className="truncate text-[10px] text-[#9AA5A0]">{roleLabel}</p>
        </div>
      </Link>
      <p className="mt-1 truncate px-2 text-[10px] text-[#9AA5A0]">
        {department ?? "Property moderation"}
      </p>
      <div className="mt-1 flex items-center justify-between gap-1">
        <Link
          href="/"
          className="flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-[#78847F] hover:bg-[#F7F8F7] hover:text-[#26332F]"
        >
          <Icon name="external" className="h-3.5 w-3.5" />
          Public site
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-8 rounded-lg px-2 text-[11px] font-semibold text-[#78847F] hover:bg-[#F7F8F7] hover:text-[#26332F]"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

export function ModeratorShell({
  children,
  name,
  roleLabel,
  department,
  queueCount,
  reportCount,
  assignedCount,
}: {
  children: ReactNode;
  name: string;
  roleLabel: string;
  department: string | null;
  queueCount: number;
  reportCount: number;
  assignedCount: number;
}) {
  const pathname = usePathname() ?? "/moderator";
  const router = useRouter();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  async function signOut() {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8F7] md:flex-row">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#E5EAE7] bg-white md:flex">
        <div className="flex h-16 items-center border-b border-[#F1F4F2] px-4">
          <Brand />
        </div>
        <div className="border-b border-[#F1F4F2] px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9AA5A0]">
            Property moderation
          </p>
          <p className="truncate text-sm font-black text-[#26332F]">{name}</p>
          <Link
            href="/moderator/queue"
            className="mt-2 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
          >
            <Icon name="shield" className="h-3.5 w-3.5" />
            Start reviewing
          </Link>
        </div>
        <NavList
          pathname={pathname}
          queueCount={queueCount}
          reportCount={reportCount}
          assignedCount={assignedCount}
        />
        <ProfileBlock
          name={name}
          roleLabel={roleLabel}
          department={department}
          onSignOut={signOut}
        />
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
        <Link
          href="/moderator/queue"
          aria-label="Review queue"
          className="relative grid h-9 w-9 place-items-center rounded-lg text-[#26332F] hover:bg-[#F7F8F7]"
        >
          <Icon name="queue" className="h-5 w-5" />
          {queueCount > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F06B56]" />
          )}
        </Link>
      </header>

      <div className="min-w-0 flex-1 pb-16 md:pb-0">{children}</div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E5EAE7] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Moderator quick links"
      >
        {MOBILE_NAV.map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-bold " +
                (active ? "text-[#087E73]" : "text-[#78847F]")
              }
            >
              <Icon name={item.icon} className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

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
                Property moderation
              </p>
              <p className="truncate text-sm font-black text-[#26332F]">
                {name}
              </p>
            </div>
            <NavList
              pathname={pathname}
              queueCount={queueCount}
              reportCount={reportCount}
              assignedCount={assignedCount}
              onNavigate={() => setOpenPath(null)}
            />
            <ProfileBlock
              name={name}
              roleLabel={roleLabel}
              department={department}
              onSignOut={signOut}
            />
          </div>
        </div>
      )}
    </div>
  );
}
