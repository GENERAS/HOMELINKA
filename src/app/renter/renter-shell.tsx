"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

type IconName =
  | "overview"
  | "search"
  | "heart"
  | "compare"
  | "unlock"
  | "activity"
  | "history"
  | "bell"
  | "flag"
  | "user"
  | "settings"
  | "shield"
  | "menu"
  | "close"
  | "external"
  | "plus";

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
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16.5 16.5 4 4" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
    ),
    compare: (
      <>
        <path d="M8 3v18M16 3v18" />
        <path d="M3 7h5M16 7h5M3 17h5M16 17h5" />
      </>
    ),
    unlock: (
      <>
        <rect x="4" y="10" width="16" height="10" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 7.4-2" />
        <path d="M12 14v2" />
      </>
    ),
    activity: (
      <>
        <path d="M3 12h4l2.5-6 4 12 2.5-6h5" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7" />
        <path d="M3 4v5h5" />
        <path d="M12 8v4l3 2" />
      </>
    ),
    bell: (
      <>
        <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z" />
        <path d="M9.5 20a2.5 2.5 0 0 0 5 0" />
      </>
    ),
    flag: (
      <>
        <path d="M5 21V4" />
        <path d="M5 4h11l-2 4 2 4H5" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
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
    plus: <path d="M12 5v14M5 12h14" />,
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
  unread?: boolean;
};

const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: "Discover",
    items: [
      { href: "/renter", label: "Overview", icon: "overview" },
      { href: "/renter/find", label: "Find Properties", icon: "search" },
      { href: "/renter/saved", label: "Saved Properties", icon: "heart" },
      { href: "/renter/compare", label: "Compare Properties", icon: "compare" },
    ],
  },
  {
    label: "My rental journey",
    items: [
      { href: "/renter/unlocks", label: "My Contact Unlocks", icon: "unlock" },
      { href: "/renter/activity", label: "My Rental Activity", icon: "activity" },
      { href: "/renter/searches", label: "Recent Searches", icon: "history" },
    ],
  },
  {
    label: "Account & support",
    items: [
      {
        href: "/renter/notifications",
        label: "Notifications",
        icon: "bell",
        unread: true,
      },
      {
        href: "/renter/reports",
        label: "Reports & Complaints",
        icon: "flag",
      },
      { href: "/renter/profile", label: "My Profile", icon: "user" },
      {
        href: "/renter/settings",
        label: "Settings & Security",
        icon: "settings",
      },
    ],
  },
];

const MOBILE_NAV: NavItem[] = [
  { href: "/renter", label: "Overview", icon: "overview" },
  { href: "/renter/find", label: "Find", icon: "search" },
  { href: "/renter/saved", label: "Saved", icon: "heart" },
  { href: "/renter/activity", label: "Activity", icon: "activity" },
  { href: "/renter/notifications", label: "Alerts", icon: "bell", unread: true },
];

function isActive(pathname: string, item: NavItem) {
  if (item.href === "/renter") return pathname === "/renter";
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
    <nav
      className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      aria-label="Renter workspace"
    >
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
    <Link href="/renter" className="flex items-center gap-2">
      <Image
        src="/homelinka-logo.png"
        alt="HomeLinka"
        width={465}
        height={112}
        className="h-7 w-auto"
      />
      <span className="sr-only">HomeLinka renter dashboard</span>
    </Link>
  );
}

function ProfileBlock({
  name,
  phone,
  onSignOut,
}: {
  name: string;
  phone: string;
  onSignOut: () => void;
}) {
  const initial = (name.trim()[0] ?? "R").toUpperCase();
  return (
    <div className="border-t border-[#F1F4F2] p-3">
      <Link
        href="/renter/profile"
        className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-[#F7F8F7]"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E8F5F2] text-xs font-black text-[#05584F]">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-[#26332F]">{name}</p>
          <p className="truncate text-[10px] text-[#9AA5A0]">{phone}</p>
        </div>
      </Link>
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

export function RenterShell({
  children,
  name,
  phone,
  unread,
}: {
  children: ReactNode;
  name: string;
  phone: string;
  unread: number;
}) {
  const pathname = usePathname() ?? "/renter";
  const router = useRouter();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  async function signOut() {
    try {
      await fetch("/api/seeker/session", { method: "DELETE" });
    } finally {
      router.replace("/");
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
            Renter
          </p>
          <p className="truncate text-sm font-black text-[#26332F]">
            {name}
          </p>
          <Link
            href="/renter/find"
            className="mt-2 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
          >
            <Icon name="search" className="h-3.5 w-3.5" />
            Find a home
          </Link>
        </div>
        <NavList pathname={pathname} unread={unread} />
        <ProfileBlock name={name} phone={phone} onSignOut={signOut} />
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
          href="/renter/notifications"
          aria-label={
            unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
          }
          className="relative grid h-9 w-9 place-items-center rounded-lg text-[#26332F] hover:bg-[#F7F8F7]"
        >
          <Icon name="bell" className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F06B56]" />
          )}
        </Link>
      </header>

      <div className="min-w-0 flex-1 pb-16 md:pb-0">{children}</div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E5EAE7] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Renter quick links"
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
              {item.unread && unread > 0 && (
                <span className="absolute right-1/2 top-2 h-1.5 w-1.5 -translate-y-1/2 translate-x-4 rounded-full bg-[#F06B56]" />
              )}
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
                Renter
              </p>
              <p className="truncate text-sm font-black text-[#26332F]">
                {name}
              </p>
            </div>
            <NavList
              pathname={pathname}
              unread={unread}
              onNavigate={() => setOpenPath(null)}
            />
            <ProfileBlock name={name} phone={phone} onSignOut={signOut} />
          </div>
        </div>
      )}
    </div>
  );
}
