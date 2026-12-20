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
  "inline-flex min-h-11 items-center text-sm text-secondary hover:text-brand-600  ";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-border bg-white  ">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 xl:px-8">
        <div className="grid gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,2.4fr)]">
          <div>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2.5"
              aria-label="HomeLinka home"
            >
              <Image
                src="/homelinka-logo.png"
                alt="HomeLinka"
                width={465}
                height={112}
                className="h-8 w-auto"
              />
            </Link>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-secondary ">
              Find rental homes across Rwanda and contact landlords directly.
            </p>
            <p className="mt-3 text-xs font-semibold text-muted">
              500 RWF per contact unlock. Browsing is free.
            </p>
          </div>

          <div className="hidden gap-6 md:grid md:grid-cols-4">
            {groups.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-bold uppercase tracking-wide text-ink ">
                  {group.title}
                </p>
                <ul className="mt-1.5 space-y-0.5">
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

          <div className="md:hidden">
            {groups.map((group) => (
              <details
                key={group.title}
                className="group border-b border-border py-1 "
              >
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-bold text-ink [&::-webkit-details-marker]:hidden ">
                  {group.title}
                  <span
                    aria-hidden="true"
                    className="text-lg font-medium text-muted group-open:hidden"
                  >
                    +
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden text-lg font-medium text-muted group-open:inline"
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

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted ">
          <p>&copy; HomeLinka. All rights reserved.</p>
          <p>Built for renters and landlords in Rwanda.</p>
        </div>
      </div>
    </footer>
  );
}

