import Image from "next/image";
import Link from "next/link";

const groups = [
  {
    title: "Discover",
    links: [
      { href: "/areas", label: "Explore areas" },
      { href: "/property-types", label: "Property types" },
      { href: "/map", label: "Map view" },
      { href: "/?sort=newest", label: "Recently added" },
    ],
  },
  {
    title: "Renters",
    links: [
      { href: "/saved", label: "Saved homes" },
      { href: "/login", label: "Sign in" },
      { href: "/restore", label: "Restore unlocks" },
      { href: "/help", label: "Help centre" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Landlords",
    links: [
      { href: "/list-property", label: "List a property" },
      { href: "/for-landlords", label: "For landlords" },
      { href: "/help", label: "Landlord help" },
    ],
  },
  {
    title: "Platform",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/pricing", label: "Pricing" },
      { href: "/safety/verification", label: "Verification" },
      { href: "/safety", label: "Safety" },
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

const linkClass =
  "inline-flex min-h-11 items-center text-sm text-slate-400 transition-colors hover:text-white";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-white/10 bg-ink text-slate-300">
      <div className="mx-auto w-full max-w-7xl px-4 pb-24 pt-14 sm:px-6 lg:px-8 lg:pb-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2.8fr)]">
          <div>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2.5"
              aria-label="HomeLinka home"
            >
              <Image
                src="/homelinka-logo-transparent.png"
                alt="HomeLinka"
                width={465}
                height={112}
                className="h-10 w-auto brightness-0 invert"
              />
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              Find rental homes across Rwanda and contact landlords directly.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200">
              <span className="h-2 w-2 rounded-full bg-brand-400" aria-hidden="true" />
              500 RWF per contact unlock. Browsing is free.
            </p>
          </div>

          <div className="hidden grid-cols-2 gap-8 sm:grid sm:grid-cols-4">
            {groups.map((group) => (
              <div key={group.title}>
                <p className="mb-4 text-xs font-black uppercase tracking-[0.16em] text-white">
                  {group.title}
                </p>
                <ul className="space-y-2">
                  {group.links.map((link) => (
                    <li key={`${group.title}-${link.label}`}>
                      <Link href={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="sm:hidden">
            {groups.map((group) => (
              <details
                key={group.title}
                className="group border-b border-white/10 py-1"
              >
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-bold text-white [&::-webkit-details-marker]:hidden">
                  {group.title}
                  <span
                    aria-hidden="true"
                    className="text-lg font-medium text-slate-500 group-open:hidden"
                  >
                    +
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden text-lg font-medium text-slate-500 group-open:inline"
                  >
                    -
                  </span>
                </summary>
                <ul className="pb-2">
                  {group.links.map((link) => (
                    <li key={`${group.title}-${link.label}`}>
                      <Link href={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; HomeLinka. All rights reserved.</p>
          <p>Built for renters and landlords in Rwanda.</p>
        </div>
      </div>
    </footer>
  );
}
