"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
          <div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />
        </main>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState(
    searchParams.get("identifier") ?? "",
  );
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const next = searchParams.get("next");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, mfaCode }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        const code = payload?.error;
        if (code === "mfa_required" || code === "invalid_mfa_code") {
          setError(
            code === "mfa_required"
              ? "Enter the 6-digit code from your authenticator app."
              : "That authenticator code is not valid.",
          );
        } else if (code === "mfa_enrollment_required") {
          setError("Multi-factor authentication must be set up first.");
        } else if (code === "access_expired") {
          setError("Your staff access has expired. Contact an administrator.");
        } else if (code === "account_not_active") {
          setError("This account is not active.");
        } else {
          setError("Wrong phone/email or password.");
        }
        return;
      }
      router.replace(
        next ? `/auth/continue?next=${encodeURIComponent(next)}` : "/admin",
      );
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      <div className="mb-5 inline-flex w-fit rounded-lg bg-white p-3">
        <Image
          src="/homelinka-logo.png"
          alt="HomeLinka"
          width={465}
          height={112}
          priority
          className="h-9 w-auto"
        />
      </div>
      <h1 className="text-xl font-bold text-ink ">
        Staff login
      </h1>
      <p className="mt-1 text-sm text-muted">
        Sign in with your staff phone/email. The owner can leave the first field
        blank and use the owner password.
      </p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          type="text"
          autoComplete="username"
          placeholder="Staff phone or email (optional for owner)"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500  "
        />
        <input
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500  "
        />
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="Authenticator code (if enabled)"
          value={mfaCode}
          onChange={(e) =>
            setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500  "
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 w-full rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
