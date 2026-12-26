"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { isValidEmail, normalizeEmail } from "@/lib/otp";
import { isRwandanPhone } from "@/lib/phone";

type Mode = "login" | "register" | "recover";
type Channel = "phone" | "email";

const STORAGE_KEY = "inzu_phone";
const EMAIL_STORAGE_KEY = "inzu_email";
const CHANNEL_STORAGE_KEY = "inzu_auth_channel";

const COPY: Record<
  Mode,
  { title: string; description: string; action: string; showName: boolean }
> = {
  login: {
    title: "Sign in",
    description:
      "Use your phone number or email. We send a 6-digit code to verify it's you.",
    action: "Sign in",
    showName: false,
  },
  register: {
    title: "Create your account",
    description:
      "Verify your phone number or email to save homes, keep unlocks and use your rental workspace.",
    action: "Create account",
    showName: true,
  },
  recover: {
    title: "Recover access",
    description:
      "No password reset needed. Verify your phone number or email to restore your account and unlocks.",
    action: "Continue",
    showName: false,
  },
};

const field =
  "w-full rounded-xl border border-border-strong bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-brand-500";

export function AuthEntryForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [channel, setChannel] = useState<Channel>("phone");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const normalizedPhone = phone.replace(/\D/g, "");
  const normalizedEmail = normalizeEmail(email);
  const copy = COPY[mode];
  const canSend =
    channel === "phone"
      ? isRwandanPhone(normalizedPhone)
      : isValidEmail(normalizedEmail);

  useEffect(() => {
    queueMicrotask(() => {
      const savedPhone = localStorage.getItem(STORAGE_KEY);
      if (savedPhone && isRwandanPhone(savedPhone)) setPhone(savedPhone);
      const savedEmail = localStorage.getItem(EMAIL_STORAGE_KEY);
      if (savedEmail && isValidEmail(normalizeEmail(savedEmail))) setEmail(savedEmail);
      const savedChannel = localStorage.getItem(CHANNEL_STORAGE_KEY);
      if (savedChannel === "email" || savedChannel === "phone") setChannel(savedChannel);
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
        body: JSON.stringify({
          channel,
          ...(channel === "phone" ? { phone: normalizedPhone } : { email: normalizedEmail }),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        debugCode?: string;
      } | null;
      if (!response.ok) {
        setError(
          data?.error === "too_many_requests"
            ? "Too many codes requested. Wait a few minutes."
            : data?.error === "invalid_email"
              ? "Enter a valid email address."
              : data?.error === "invalid_phone"
                ? "Enter a valid Rwandan phone number."
                : "We could not send the code. Try again.",
        );
        return;
      }
      setCodeSent(true);
      setMessage(
        data?.debugCode
          ? `Dev code: ${data.debugCode}`
          : channel === "phone"
            ? "We sent a 6-digit code by SMS."
            : "We sent a 6-digit code to your email.",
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
          channel,
          code,
          ...(channel === "phone" ? { phone: normalizedPhone } : { email: normalizedEmail }),
          ...(mode === "register" && fullName.trim() ? { fullName: fullName.trim() } : {}),
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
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
      localStorage.setItem(CHANNEL_STORAGE_KEY, channel);
      if (channel === "phone") localStorage.setItem(STORAGE_KEY, normalizedPhone);
      else localStorage.setItem(EMAIL_STORAGE_KEY, normalizedEmail);
      const next = searchParams.get("next");
      const destination = next
        ? `/auth/continue?next=${encodeURIComponent(next)}`
        : mode === "recover"
          ? "/auth/continue?next=%2Funlocks"
          : "/auth/continue";
      setMessage("Verified. Opening your workspace...");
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
      <p className="mt-1 text-sm leading-relaxed text-muted">{copy.description}</p>

      {!codeSent ? (
        <div className="mt-4 space-y-3">
          <div>
            <span className="text-xs font-semibold text-secondary">Get code by</span>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(["phone", "email"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setChannel(value);
                    setCodeSent(false);
                    setCode("");
                    setMessage(null);
                    setError(null);
                  }}
                  className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${channel === value ? "border-brand-500 bg-brand-50 text-brand-700" : "border-border-strong bg-white text-secondary"}`}
                >
                  {value === "phone" ? "Phone (SMS)" : "Email"}
                </button>
              ))}
            </div>
          </div>
          {copy.showName && (
            <label className="block">
              <span className="text-xs font-semibold text-secondary">Full name (optional)</span>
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
          {channel === "phone" ? (
            <label className="block">
              <span className="text-xs font-semibold text-secondary">Phone number</span>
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
          ) : (
            <label className="block">
              <span className="text-xs font-semibold text-secondary">Email address</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setCodeSent(false);
                  setMessage(null);
                  setError(null);
                }}
                placeholder="you@example.com"
                className={`${field} mt-1`}
              />
            </label>
          )}
          <button
            type="button"
            onClick={sendCode}
            disabled={busy || !canSend}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {busy ? "Sending..." : "Send code"}
          </button>
          <p className="text-xs text-muted">
            {channel === "phone"
              ? "No phone/SIM? Choose Email above."
              : "Use an email you can access on this device."}
          </p>
        </div>
      ) : (
        <form onSubmit={verifyCode} className="mt-4 space-y-3">
          <p className="rounded-xl bg-surface-muted px-3 py-2 text-sm text-secondary">
            Code sent to {channel === "phone" ? normalizedPhone : normalizedEmail}
          </p>
          <label className="block">
            <span className="text-xs font-semibold text-secondary">6-digit code</span>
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
            {busy ? "Verifying..." : copy.action}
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
