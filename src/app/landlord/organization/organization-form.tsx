"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const FIELD =
  "min-h-10 w-full rounded-lg border border-[#D7DEDA] px-3 py-2 text-sm outline-none focus:border-[#087E73]";

export function OrganizationForm({ name }: { name: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/landlord/organization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: data.get("name") }),
      });
      if (!response.ok) {
        setError("The organization name could not be updated.");
        return;
      }
      setMessage("Organization name updated.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label
          htmlFor="organization-name"
          className="text-[11px] font-bold text-[#5C6964]"
        >
          Organization name
        </label>
        <input
          id="organization-name"
          name="name"
          defaultValue={name}
          required
          minLength={2}
          maxLength={120}
          className={FIELD}
        />
        <p className="mt-1 text-[11px] text-[#78847F]">
          This name appears on your workspace and team invitations.
        </p>
      </div>
      {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
      {message && (
        <p className="text-xs font-semibold text-[#21865B]">{message}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-10 rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save organization"}
      </button>
    </form>
  );
}
