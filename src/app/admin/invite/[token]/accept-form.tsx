"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AcceptInviteForm({ token }: { token: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/invite/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, name }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        identifier?: string;
      } | null;
      if (!res.ok) {
        setError(
          data?.error === "invite_invalid_or_expired"
            ? "This invitation is invalid or has expired."
            : data?.error === "password_too_short"
              ? "Use at least 10 characters."
              : "Could not accept the invitation.",
        );
        return;
      }
      router.replace(
        data?.identifier
          ? `/admin/login?identifier=${encodeURIComponent(data.identifier)}`
          : "/admin/login",
      );
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <input
        type="text"
        autoComplete="name"
        placeholder="Full name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500"
      />
      <input
        type="password"
        autoComplete="new-password"
        placeholder="Password (10+ characters)"
        minLength={10}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
        className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500"
      />
      <input
        type="password"
        autoComplete="new-password"
        placeholder="Confirm password"
        minLength={10}
        value={confirm}
        onChange={(event) => setConfirm(event.target.value)}
        required
        className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="min-h-11 w-full rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {loading ? "Activating…" : "Activate account"}
      </button>
    </form>
  );
}
