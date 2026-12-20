"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

export function TrackActivityButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function track() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/renter/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, stage: "interested" }),
      });
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      if (!response.ok) {
        setMessage("Could not add to your journey.");
        return;
      }
      router.push("/renter/activity");
    } catch {
      setMessage("Could not add to your journey.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={track}
        disabled={busy}
        className="inline-flex min-h-11 items-center rounded-full border border-brand-500 bg-white px-3 text-xs font-semibold text-brand-600 hover:bg-brand-50 disabled:opacity-60"
      >
        {busy ? "Adding…" : "Track in my journey"}
      </button>
      {message && <span className="text-[10px] text-red-600">{message}</span>}
    </div>
  );
}
