"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { isRwandanPhone } from "@/lib/phone";

type Mode = "login" | "register" | "recover";

const STORAGE_KEY = "inzu_phone";

const COPY: Record<
  Mode,
  { title: string; description: string; action: string; showName: boolean }
> = {
  login: {
    title: "Sign in",
    description:
      "Use the phone number linked to your HomeLinka account. We send a 6-digit code by SMS.",
    action: "Sign in",
    showName: false,
  },
  register: {
    title: "Create your account",
    description:
      "Verify your phone number to save homes, keep unlocks and use your rental workspace.",
    action: "Create account",
    showName: true,
  },
  recover: {
    title: "Recover access",
    description:
      "HomeLinka has no password to reset. Verify your phone number to restore your account and unlocks.",
    action: "Continue",
    showName: false,
  },
};

const field =
  "w-full rounded-xl border border-border-strong bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-brand-500";

export function AuthEntryForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const normalizedPhone = phone.replace(/\D/g, "");
  const copy = COPY[mode];

  useEffect(() => {
    queueMicrotask(() => {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && isRwandanPhone(saved)) setPhone(saved);
    });
  }, []);

  async function sendCode() {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalizedPhone }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        debugCode?: string;
      } | null;
      if (!response.ok) {
        setError(
          data?.error === "too_many_requests"
            ? "Too many codes requested. Wait a few minutes."
            : "We could not send the code. Try again.",
        );
        return;
      }
      setCodeSent(true);
      setMessage(
        data?.debugCode
          ? `Dev code: ${data.debugCode}`
          : "We sent a 6-digit code by SMS.",
      );
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalizedPhone,
          code,
          ...(mode === "register" && fullName.trim()
            ? { fullName: fullName.trim() }
            : {}),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(
          data?.error === "code_expired"
            ? "That code expired. Request a new one."
            : data?.error === "too_many_attempts"
              ? "Too many wrong attempts. Request a new code."
              : "Wrong code. Check it and try again.",
        );
        return;
      }
      localStorage.setItem(STORAGE_KEY, normalizedPhone);
      const next = searchParams.get("next");
      const destination = next
        ? `/auth/continue?next=${encodeURIComponent(next)}`
        : mode === "recover"
          ? "/auth/continue?next=%2Funlocks"
          : "/auth/continue";
      setMessage("Phone verified. Opening your workspace…");
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-white p-4 sm:p-5">
      <h1 className="text-xl font-bold text-ink">{copy.title}</h1>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        {copy.description}
      </p>

      {!codeSent ? (
        <div className="mt-4 space-y-3">
          {copy.showName && (
            <label className="block">
              <span className="text-xs font-semibold text-secondary">
                Full name (optional)
              </span>
              <input
                type="text"
                autoComplete="name"
                maxLength={100}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your name"
                className={`${field} mt-1`}
              />
            </label>
          )}
          <label className="block">
            <span className="text-xs font-semibold text-secondary">
              Phone number
            </span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setCodeSent(false);
                setMessage(null);
                setError(null);
              }}
              placeholder="0788 123 456"
              className={`${field} mt-1`}
            />
          </label>
          <button
            type="button"
            onClick={sendCode}
            disabled={busy || !isRwandanPhone(normalizedPhone)}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {busy ? "Sending…" : "Send code"}
          </button>
        </div>
      ) : (
        <form onSubmit={verifyCode} className="mt-4 space-y-3">
          <p className="rounded-xl bg-surface-muted px-3 py-2 text-sm text-secondary">
            Code sent to {normalizedPhone}
          </p>
          <label className="block">
            <span className="text-xs font-semibold text-secondary">
              6-digit code
            </span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="000000"
              className={`${field} mt-1`}
            />
          </label>
          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {busy ? "Verifying…" : copy.action}
          </button>
          <button
            type="button"
            onClick={sendCode}
            disabled={busy}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 underline disabled:opacity-60"
          >
            Send a new code
          </button>
        </form>
      )}

      {message && <p className="mt-3 text-sm text-muted">{message}</p>}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
