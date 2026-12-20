"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SeekerSignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/seeker/session", { method: "DELETE" });
      try {
        localStorage.removeItem("inzu_phone");
      } catch {
        // Storage can be unavailable.
      }
      router.replace("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={busy}
      className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-xs font-semibold text-secondary hover:bg-surface-muted disabled:opacity-60  "
    >
      {busy ? "Signing out..." : "Sign out"}
    </button>
  );
}
