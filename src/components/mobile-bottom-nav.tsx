"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  active: (pathname: string) => boolean;
  icon: React.ReactNode;
};

const iconClass = "h-5 w-5";

const items: NavItem[] = [
  {
    href: "/",
    label: "Home",
    active: (pathname) =>
      pathname === "/" || pathname.startsWith("/listings/"),
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className={iconClass}
        aria-hidden="true"
      >
        <path d="m3 10.5 9-7.5 9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </svg>
    ),
  },
  {
    href: "/areas",
    label: "Areas",
    active: (pathname) => pathname.startsWith("/areas"),
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className={iconClass}
        aria-hidden="true"
      >
        <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    ),
  },
  {
    href: "/saved",
    label: "Saved",
    active: (pathname) => pathname.startsWith("/saved"),
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className={iconClass}
        aria-hidden="true"
      >
        <path d="M6 3h12v18l-6-4-6 4V3Z" />
      </svg>
    ),
  },
  {
    href: "/how-it-works",
    label: "How it works",
    active: (pathname) => pathname.startsWith("/how-it-works"),
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className={iconClass}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9a2.7 2.7 0 0 1 5 .9c0 1.8-2.5 2.1-2.5 4.1" />
        <circle cx="12" cy="16.8" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    href: "/account",
    label: "Account",
    active: (pathname) => pathname.startsWith("/account"),
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className={iconClass}
        aria-hidden="true"
      >
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    ),
  },
];

export function MobileBottomNav() {
  const pathname = usePathname() ?? "/";

  if (pathname.startsWith("/admin") || pathname.startsWith("/landlord")) {
    return null;
  }

  return (
    <>
      <div
        className="h-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))] sm:hidden"
        aria-hidden="true"
      />
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur   sm:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {items.map((item) => {
            const current = item.active(pathname);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={
                    "mx-0.5 my-1 flex min-h-[calc(var(--bottom-nav-height)-0.5rem)] flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-semibold " +
                    (current
                      ? "bg-brand-50 text-brand-700  "
                      : "text-muted ")
                  }
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
