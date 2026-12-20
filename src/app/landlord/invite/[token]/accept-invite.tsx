"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AcceptInvite({
  token,
  organizationName,
}: {
  token: string;
  organizationName: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/landlord/invite/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(
          payload?.error === "invite_expired"
            ? "This invitation has expired. Ask the owner for a new link."
            : payload?.error === "phone_mismatch"
              ? "Sign in with the invited phone number."
              : "Could not accept the invitation.",
        );
        return;
      }
      router.replace("/landlord");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 text-xs">
      <p className="text-[#78847F]">
        You have been invited to manage properties for{" "}
        <span className="font-bold text-[#26332F]">
          {organizationName ?? "this organization"}
        </span>
        . The owner controls which properties and actions you can access.
      </p>
      <button
        type="button"
        onClick={() => void accept()}
        disabled={busy}
        className="mt-4 min-h-10 rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
      >
        {busy ? "Accepting…" : "Accept invitation"}
      </button>
      {error && <p className="mt-2 text-red-700">{error}</p>}
    </div>
  );
}
