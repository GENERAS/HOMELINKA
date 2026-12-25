"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { MarketSwitcher } from "@/components/market-switcher";

type Workspace = { key: string; label: string; href: string; section: string };
const exploreLinks = [
  { href: "/areas", label: "Explore areas" },
  { href: "/property-types", label: "Property types" },
  { href: "/map", label: "Map search" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/safety", label: "Safety tips" },
  { href: "/help", label: "Help centre" },
];

export function SiteHeader() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  useEffect(() => {
    void fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d && Array.isArray(d.workspaces)) setWorkspaces(d.workspaces as Workspace[]); })
      .catch(() => {});
  }, []);
  const primary = workspaces[0];
  const hasMultiple = workspaces.length > 1;
  const mobileLinks = [
    { href: "/areas", label: "Explore areas" },
    { href: "/property-types", label: "Property types" },
    { href: "/map", label: "Map search" },
    { href: "/how-it-works", label: "How it works" },
    { href: "/pricing", label: "Pricing" },
    { href: "/safety", label: "Safety" },
    { href: "/saved", label: "Saved" },
    ...(primary ? [{ href: primary.href, label: primary.label }] : [{ href: "/login", label: "Sign in" }]),
    ...(hasMultiple ? [{ href: "/auth/continue", label: "Switch workspace" }] : []),
    ...(!primary ? [{ href: "/restore", label: "Restore unlocks" }] : []),
    { href: "/account", label: "Account" },
    { href: "/?mode=short_stay", label: "Short stays" },
    { href: "/help", label: "Help" },
  ];
  const navLinkClass =
    "relative inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-semibold text-white/90 transition-colors after:absolute after:bottom-1 after:left-2 after:h-0.5 after:w-0 after:rounded-full after:bg-brand-300 after:transition-all after:duration-200 hover:text-white hover:after:w-[calc(100%-1rem)]";

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-gradient-to-r from-slate-900 via-slate-800 to-brand-950 shadow-lg">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-h-11 min-w-0 items-center" aria-label="HomeLinka home">
          <span className="rounded-xl bg-white px-2.5 py-1 shadow-sm ring-1 ring-white/60 transition-transform group-hover:scale-[1.02]">
            <Image src="/homelinka-logo-transparent.png" alt="HomeLinka" width={465} height={112} priority className="h-9 w-auto" />
          </span>
        </Link>
        <div className="hidden lg:block">
          <MarketSwitcher compact />
        </div>
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          <Link href="/?mode=long_term" className={navLinkClass}>For rent</Link>
          <Link href="/?mode=short_stay" className={navLinkClass}>Short stay</Link>
          <details className="relative">
            <summary className={`${navLinkClass} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              Explore
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="ml-1 h-3.5 w-3.5" aria-hidden="true"><path d="m5 7 5 5 5-5" /></svg>
            </summary>
            <div className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-white py-2 shadow-dropdown">
              {exploreLinks.map((link) => (
                <Link key={link.href} href={link.href} className="flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold text-secondary transition-colors hover:bg-brand-50 hover:text-brand-700">
                  {link.label}
                </Link>
              ))}
            </div>
          </details>
          <Link href="/pricing" className={navLinkClass}>Pricing</Link>
          <Link href="/saved" aria-label="Saved homes" className={`${navLinkClass} gap-1.5`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
            <span className="hidden lg:inline">Saved</span>
          </Link>
          {hasMultiple ? <Link href="/auth/continue" className={navLinkClass}>Workspaces</Link> : <Link href="/login" className={navLinkClass}>Sign in</Link>}
          <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-brand-400 hover:shadow-card active:translate-y-0 active:scale-[0.98]">List property</Link>
        </nav>
        <div className="flex items-center gap-1.5 md:hidden">
          <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-3 text-xs font-bold text-white shadow-sm transition-all hover:bg-brand-400 active:scale-[0.98]">List</Link>
          <details className="relative">
            <summary aria-label="Open navigation menu" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white [&::-webkit-details-marker]:hidden">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </summary>
            <div className="absolute right-0 top-full z-40 mt-2 max-h-[75vh] w-60 overflow-y-auto overflow-hidden rounded-2xl border border-border bg-white p-1.5 shadow-dropdown">
              <div className="px-1 py-1.5"><MarketSwitcher compact /></div>
              <p className="px-3 py-2 text-xs font-bold uppercase tracking-[0.16em] text-muted">Navigate</p>
              {mobileLinks.map((link) => (
                <Link key={`${link.href}-${link.label}`} href={link.href} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-secondary transition-colors hover:bg-brand-50 hover:text-brand-700">{link.label}</Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
