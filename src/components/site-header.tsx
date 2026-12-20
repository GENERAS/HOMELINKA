"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

type Workspace = { key: string; label: string; href: string; section: string };
const publicLinks = [
  { href: "/areas", label: "Explore" },
  { href: "/property-types", label: "Property types" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteHeader() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    void fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d && Array.isArray(d.workspaces)) setWorkspaces(d.workspaces as Workspace[]); })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  const primary = workspaces[0];
  const hasMultiple = workspaces.length > 1;
  const mobileLinks = [
    { href: "/areas", label: "Explore" },
    { href: "/property-types", label: "Property types" },
    { href: "/how-it-works", label: "How it works" },
    { href: "/pricing", label: "Pricing" },
    { href: "/safety", label: "Safety" },
    { href: "/saved", label: "Saved" },
    ...(primary ? [{ href: primary.href, label: primary.label }] : [{ href: "/login", label: "Sign in" }]),
    ...(hasMultiple ? [{ href: "/auth/continue", label: "Switch workspace" }] : []),
    ...(!primary ? [{ href: "/restore", label: "Restore unlocks" }] : []),
    { href: "/account", label: "Account" },
    { href: "/help", label: "Help" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-h-11 min-w-0 items-center gap-2.5" aria-label="HomeLinka home">
          <Image src="/homelinka-logo-transparent.png" alt="HomeLinka" width={465} height={112} priority className="h-10 w-auto" />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-1.5 sm:flex">
          {publicLinks.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-medium text-secondary transition-colors hover:bg-surface-muted hover:text-brand-700">{link.label}</Link>
          ))}
          <Link href="/saved" aria-label="Saved homes" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-secondary transition-colors hover:bg-surface-muted hover:text-brand-700">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
            <span className="hidden lg:inline">Saved</span>
          </Link>
          {hasMultiple ? <Link href="/auth/continue" className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-medium text-secondary transition-colors hover:bg-surface-muted hover:text-brand-700">Workspaces</Link> : null}
          {primary ? <Link href={primary.href} className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-medium text-secondary transition-colors hover:bg-surface-muted hover:text-brand-700">{primary.label}</Link> : <Link href="/login" className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-medium text-secondary transition-colors hover:bg-surface-muted hover:text-brand-700">{loaded ? "Sign in" : "Sign in"}</Link>}
          <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-brand-700 hover:shadow-card active:translate-y-0 active:scale-[0.98]">List property</Link>
        </nav>
        <div className="flex items-center gap-1.5 sm:hidden">
          <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-3 text-xs font-bold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-[0.98]">List</Link>
          <details className="relative">
            <summary aria-label="Open navigation menu" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-xl border border-border-strong bg-white text-secondary [&::-webkit-details-marker]:hidden">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </summary>
            <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-border bg-white p-1.5 shadow-dropdown">
              <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Navigate</p>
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
