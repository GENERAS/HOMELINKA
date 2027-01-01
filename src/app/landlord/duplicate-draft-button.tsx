"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DuplicateDraftButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function duplicate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/landlord/listings/${listingId}/duplicate`, {
        method: "POST",
      });
      if (!res.ok) {
        setError("Could not create a draft copy.");
        return;
      }
      router.push("/landlord/properties/new");
      router.refresh();
    } catch {
      setError("Network error while creating a draft copy.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => void duplicate()}
        disabled={busy}
        className="inline-flex min-h-10 items-center rounded-lg border border-[#D7DEDA] px-3 text-sm font-semibold text-[#26332F] hover:bg-[#F7F8F7] disabled:opacity-60"
      >
        {busy ? "Copying…" : "Duplicate as draft"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
