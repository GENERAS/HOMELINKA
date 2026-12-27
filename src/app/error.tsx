"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { reportClientIssue } from "@/components/system-health-monitor";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const pathname = usePathname() || "/";
  useEffect(() => {
    reportClientIssue(error, {
      actorType: pathname.startsWith("/admin") || pathname.startsWith("/moderator") || pathname.startsWith("/verification") || pathname.startsWith("/support") ? "admin" : pathname.startsWith("/landlord") || pathname.startsWith("/renter") ? "user" : "guest",
      category: "ui_frontend",
      whatHappened: "A page failed to render.",
      whereItHappened: pathname,
      routeOrFile: pathname,
      action: "load page",
      technicalDetails: { digest: error.digest },
    });
  }, [error, pathname]);

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#78847F]">Something went wrong</p>
        <h1 className="mt-2 text-2xl font-black text-[#26332F]">This page could not be loaded</h1>
        <p className="mt-2 text-sm text-[#5C6964]">The issue was reported automatically. You can try again or go back home.</p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => reset()} className="rounded-xl bg-[#2F6F5E] px-4 py-2 text-sm font-bold text-white">Try again</button>
          <Link href="/" className="rounded-xl border border-[#D9E2DD] px-4 py-2 text-sm font-bold text-[#26332F]">Go home</Link>
        </div>
      </div>
    </main>
  );
}
