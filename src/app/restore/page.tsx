"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isRwandanPhone, toWhatsAppNumber } from "@/lib/phone";

type Item = {
  unlockId: string;
  listingId: string;
  title: string;
  neighborhood: string;
  landlordName: string;
  landlordPhone: string;
  directions: string | null;
};

const STORAGE_KEY = "inzu_phone";

export default function RestorePage() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [sessionPhone, setSessionPhone] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    freeCredits: number;
    items: Item[];
  } | null>(null);

  const normalizedPhone = phone.replace(/\D/g, "");

  useEffect(() => {
    queueMicrotask(() => {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && isRwandanPhone(saved)) setPhone(saved);
    });

    let cancelled = false;
    (async () => {
      try {
        const session = await fetch("/api/seeker/session").then((r) =>
          r.json(),
        );
        if (cancelled || !session.phone) return;
        const data = await fetch("/api/restore").then((r) => r.json());
        if (cancelled || data.requiresVerification) return;
        setSessionPhone(data.phone);
        setPhone(data.phone);
        setResult({ freeCredits: data.freeCredits, items: data.items });
      } catch {
        // ignore bootstrap errors; the user can verify manually
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function loadItems() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/restore");
      const data = await res.json();
      if (!res.ok || data.requiresVerification) {
        setError("Could not load your unlocks. Verify your phone again.");
        return;
      }
      setSessionPhone(data.phone);
      localStorage.setItem(STORAGE_KEY, data.phone);
      setResult({ freeCredits: data.freeCredits, items: data.items });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function sendCode() {
    setOtpBusy(true);
    setOtpMessage(null);
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalizedPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpMessage(
          data.error === "too_many_requests"
            ? "Too many codes requested. Wait a few minutes."
            : "Could not send the code. Try again.",
        );
        return;
      }
      setCodeSent(true);
      setOtpMessage(
        data.debugCode
          ? `Dev code: ${data.debugCode}`
          : "We sent a 6-digit code by SMS.",
      );
    } catch {
      setOtpMessage("Network error. Try again.");
    } finally {
      setOtpBusy(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setOtpBusy(true);
    setOtpMessage(null);
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalizedPhone, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpMessage(
          data.error === "code_expired"
            ? "That code expired. Request a new one."
            : data.error === "too_many_attempts"
              ? "Too many wrong attempts. Request a new code."
              : "Wrong code. Check and try again.",
        );
        return;
      }
      localStorage.setItem(STORAGE_KEY, normalizedPhone);
      setPhone(normalizedPhone);
      setCodeSent(false);
      setCode("");
      await loadItems();
    } catch {
      setOtpMessage("Network error. Try again.");
    } finally {
      setOtpBusy(false);
    }
  }

  async function useDifferentNumber() {
    await fetch("/api/seeker/session", { method: "DELETE" });
    setSessionPhone(null);
    setResult(null);
    setCodeSent(false);
    setCode("");
    setPhone("");
    setOtpMessage(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  const field =
    "w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500  ";

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4 sm:px-6">
      <Link
        href="/"
        className="mb-3 inline-flex min-h-11 items-center text-sm font-medium text-brand-600 "
      >
        ← Back to listings
      </Link>

      <h1 className="text-xl font-bold text-ink ">
        Restore my unlocks
      </h1>
      <p className="mt-1 text-sm text-muted">
        Verify the phone number you used to unlock. We&apos;ll show every room
        you already paid for — no need to pay again.
      </p>

      {!sessionPhone && (
        <div className="mt-4 space-y-2">
          <div className="flex gap-2">
            <input
              type="tel"
              inputMode="numeric"
              placeholder="0788 123 456"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setCodeSent(false);
                setCode("");
                setOtpMessage(null);
              }}
              className={field}
            />
            <button
              type="button"
              onClick={sendCode}
              disabled={otpBusy || !isRwandanPhone(normalizedPhone)}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {otpBusy ? "Sending…" : "Send code"}
            </button>
          </div>

          {codeSent && (
            <form onSubmit={verifyCode} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={field}
              />
              <button
                type="submit"
                disabled={otpBusy || code.replace(/\D/g, "").length !== 6}
                className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
              >
                Verify
              </button>
            </form>
          )}

          {otpMessage && (
            <p className="text-xs text-muted">{otpMessage}</p>
          )}
        </div>
      )}

      {sessionPhone && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-surface-muted px-3 py-2 text-sm ">
          <span className="text-secondary ">
            Signed in as{" "}
            <span className="font-semibold text-ink ">
              {sessionPhone}
            </span>
          </span>
          <button
            type="button"
            onClick={useDifferentNumber}
            className="text-xs font-semibold text-brand-600 underline "
          >
            Use different number
          </button>
        </div>
      )}

      {(loading || error) && (
        <p className={`mt-3 text-sm ${error ? "text-red-600" : "text-muted"}`}>
          {error ?? "Loading your unlocks…"}
        </p>
      )}

      {result && (
        <div className="mt-5 space-y-3">
          <div className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm font-medium text-brand-700   ">
            Free unlock credits: {result.freeCredits}
          </div>

          {result.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border-strong p-6 text-center text-sm text-muted ">
              No unlocks found for this number yet.
            </p>
          ) : (
            result.items.map((item) => (
              <div
                key={item.unlockId}
                className="rounded-2xl border border-border bg-white p-4  "
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/listings/${item.listingId}`}
                      className="inline-flex min-h-11 items-center font-semibold text-ink hover:underline "
                    >
                      {item.title}
                    </Link>
                    <p className="text-sm text-muted">
                      {item.neighborhood} · {item.landlordName}
                    </p>
                  </div>
                  <a
                    href={`tel:${item.landlordPhone}`}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-brand-500 px-3 text-xs font-semibold text-white hover:bg-brand-600"
                  >
                    Call
                  </a>
                </div>
                {item.directions && (
                  <p className="mt-2 text-xs text-secondary ">
                    {item.directions}
                  </p>
                )}
                <a
                  href={`https://wa.me/${toWhatsAppNumber(item.landlordPhone)}?text=${encodeURIComponent(
                    `Hello ${item.landlordName}, I found your room "${item.title}" on HomeLinka. Is it still available?`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center text-xs font-semibold text-brand-600 underline "
                >
                  Chat on WhatsApp
                </a>
              </div>
            ))
          )}
        </div>
      )}
      </main>
      <SiteFooter />
    </>
  );
}
