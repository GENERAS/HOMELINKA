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

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-800 bg-slate-900 px-4 pb-24 pt-14 text-left text-sm text-slate-300 sm:px-6 sm:text-base lg:px-8 lg:pb-14">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-[minmax(0,1.2fr)_repeat(4,minmax(0,1fr))]">
        <div className="col-span-2 space-y-4 md:col-span-4 lg:col-span-1">
          <Link href="/" className="inline-flex items-center" aria-label="HomeLinka home">
            <Image
              src="/homelinka-logo-transparent.png"
              alt="HomeLinka"
              width={465}
              height={112}
              className="h-10 w-auto brightness-0 invert"
            />
          </Link>
          <p className="max-w-sm text-sm font-medium leading-relaxed text-slate-400 sm:text-base">
            Find rental homes across Rwanda and contact landlords directly. Built for long-term rentals and short stays.
          </p>
          <p className="text-sm font-medium text-slate-400 sm:text-base">
            Kigali, Rwanda
            <br />
            Browsing is free. 500 RWF per contact unlock.
          </p>
        </div>

        {groups.map((group) => (
          <div key={group.title}>
            <h4 className="mb-4 text-base font-extrabold uppercase tracking-wider text-white">
              {group.title}
            </h4>
            <ul className="space-y-3 text-sm font-medium sm:text-base">
              {group.links.map((link) => (
                <li key={`${group.title}-${link.label}`}>
                  <Link href={link.href} className="text-slate-400 transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-10 flex w-full max-w-7xl flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-center text-sm text-slate-400 sm:flex-row sm:text-left">
        <p>&copy; HomeLinka. All rights reserved.</p>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-medium">
          <Link href="/help" className="transition-colors hover:text-white">Help Centre</Link>
          <Link href="/contact" className="transition-colors hover:text-white">Contact</Link>
          <Link href="/terms" className="transition-colors hover:text-white">Terms</Link>
          <Link href="/privacy" className="transition-colors hover:text-white">Privacy</Link>
        </div>
      </div>
    </footer>
  );
}
