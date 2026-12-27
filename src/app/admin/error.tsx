"use client";

import { useEffect } from "react";
import Link from "next/link";
import { reportClientIssue } from "@/components/system-health-monitor";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientIssue(error, {
      actorType: "admin",
      category: "admin_control",
      whatHappened: "An admin dashboard page failed to render.",
      whereItHappened: typeof window !== "undefined" ? window.location.pathname : "/admin",
      routeOrFile: typeof window !== "undefined" ? window.location.pathname : "/admin",
      action: "use admin dashboard",
      technicalDetails: { digest: error.digest },
    });
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-red-600">Admin dashboard error</p>
        <h1 className="mt-2 text-2xl font-black text-[#26332F]">This admin view hit a problem</h1>
        <p className="mt-2 text-sm text-[#5C6964]">The issue was reported automatically. Other admin areas may still work.</p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => reset()} className="rounded-xl bg-[#2F6F5E] px-4 py-2 text-sm font-bold text-white">Retry</button>
          <Link href="/admin" className="rounded-xl border border-[#D9E2DD] px-4 py-2 text-sm font-bold text-[#26332F]">Admin home</Link>
        </div>
      </div>
    </div>
  );
}
