"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { UNLOCK_PRICE_RWF } from "@/lib/constants";
import { isRwandanPhone, toWhatsAppNumber } from "@/lib/phone";

type Contact = {
  landlordName: string;
  landlordPhone: string;
  directions: string | null;
};

type Phase =
  | "init"
  | "locked"
  | "sending"
  | "verifying"
  | "unlocking"
  | "pending"
  | "unlocked";

const STORAGE_KEY = "inzu_phone";

export function UnlockPanel({
  listingId,
  title,
  status,
  landlordFirstName,
}: {
  listingId: string;
  title: string;
  status: string;
  landlordFirstName: string;
}) {
  const [phase, setPhase] = useState<Phase>("init");
  const [phone, setPhone] = useState("");
  const [freeCredits, setFreeCredits] = useState(0);
  const [contact, setContact] = useState<Contact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [needsSession, setNeedsSession] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState("");
  const [reference, setReference] = useState<string | null>(null);
  const [mockPending, setMockPending] = useState(false);
  const [method, setMethod] = useState<"mtn_momo" | "airtel_money">(
    "mtn_momo",
  );
  const pathname = usePathname();

  const loadContact = useCallback(async () => {
    const res = await fetch(
      `/api/unlock/contact?listingId=${encodeURIComponent(listingId)}`,
    );
    if (!res.ok) return false;
    const data: Contact = await res.json();
    setContact(data);
    setPhase("unlocked");
    return true;
  }, [listingId]);

  const checkStatus = useCallback(async () => {
    const res = await fetch(
      `/api/unlock/status?listingId=${encodeURIComponent(listingId)}`,
    );
    if (!res.ok) {
      setPhase("locked");
      return;
    }
    const data: {
      unlocked: boolean;
      freeCredits: number;
      needsSession?: boolean;
      paymentStatus?: string | null;
      reference?: string | null;
      failureReason?: string | null;
      mock?: boolean;
    } = await res.json();
    setFreeCredits(data.freeCredits);
    setNeedsSession(Boolean(data.needsSession));
    if (data.unlocked) {
      await loadContact();
    } else if (data.paymentStatus === "pending") {
      setReference(data.reference ?? null);
      setMockPending(Boolean(data.mock));
      setPhase("pending");
    } else if (data.paymentStatus === "failed") {
      setError(
        data.failureReason
          ? `Payment failed: ${data.failureReason}`
          : "Payment failed. Try again.",
      );
      setPhase("locked");
    } else {
      setPhase("locked");
    }
  }, [listingId, loadContact]);

  useEffect(() => {
    queueMicrotask(() => {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && isRwandanPhone(saved)) setPhone(saved);
      void checkStatus();
    });
  }, [checkStatus]);

  async function completeMock(ref: string) {
    setPhase("unlocking");
    const res = await fetch("/api/payments/mock/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: ref }),
    });
    if (!res.ok) {
      setError(
        res.status === 403
          ? "Demo payment completion is disabled here. Use the staging key or a live payment provider."
          : "Could not complete the demo payment.",
      );
      setPhase("pending");
      return;
    }
    const loaded = await loadContact();
    if (!loaded) {
      await checkStatus();
    }
  }

  async function refreshPaymentStatus() {
    setError(null);
    setPhase("unlocking");
    await checkStatus();
  }

  async function waitForPayment(ref: string) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      const res = await fetch(
        `/api/unlock/status?listingId=${encodeURIComponent(listingId)}`,
      );
      if (!res.ok) continue;
      const data = await res.json();
      if (data.unlocked) {
        await loadContact();
        return;
      }
      if (data.paymentStatus === "failed") {
        setError(
          data.failureReason
            ? `Payment failed: ${data.failureReason}`
            : "Payment failed. Try again.",
        );
        setPhase("locked");
        return;
      }
    }
    setError(
      `Still waiting for confirmation (${ref}). Check again in a moment.`,
    );
    setPhase("pending");
  }

  async function unlock() {
    setError(null);
    setPhase("unlocking");
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, phone, paymentMethod: method }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error === "not_available"
            ? "This room is no longer available."
            : data.error === "blocked"
              ? "This number is blocked."
              : data.error === "phone_unverified"
                ? "Verify your phone number first."
                : data.error === "phone_mismatch"
                  ? "That number does not match your verified session."
                  : data.error === "payments_not_configured"
                    ? "Mobile money payments are not configured yet. Please try later."
                    : data.error === "payment_provider_failed"
                      ? "The payment provider is temporarily unavailable."
                      : "Could not complete unlock. Try again.",
        );
        setPhase("locked");
        return;
      }
      localStorage.setItem(STORAGE_KEY, phone);
      if (typeof data.freeCredits === "number") {
        setFreeCredits(data.freeCredits);
      }
      setNeedsSession(false);
      if (data.pending) {
        setReference(data.reference ?? null);
        setMockPending(Boolean(data.mock));
        setPhase("pending");
        if (data.mock && data.reference) {
          await completeMock(data.reference);
        } else if (data.reference) {
          void waitForPayment(data.reference);
        }
      } else if (data.contact) {
        setContact(data.contact as Contact);
        setPhase("unlocked");
      } else {
        await loadContact();
      }
    } catch {
      setError("Network error. Please try again.");
      setPhase("locked");
    }
  }

  async function sendCode() {
    setError(null);
    setFeedback(null);
    if (!isRwandanPhone(phone)) {
      setError("Enter a valid Rwandan number (e.g. 0788 123 456).");
      return;
    }
    setPhase("sending");
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error === "too_many_requests"
            ? "Too many codes requested. Wait 10 minutes and try again."
            : "Could not send the code. Try again.",
        );
        setPhase("locked");
        return;
      }
      localStorage.setItem(STORAGE_KEY, phone);
      setOtpSent(true);
      setCode("");
      setFeedback(
        data.debugCode
          ? `Demo code: ${data.debugCode}`
          : "Code sent. Enter the 6-digit SMS code.",
      );
      setPhase("locked");
    } catch {
      setError("Network error. Please try again.");
      setPhase("locked");
    }
  }

  async function verifyAndUnlock() {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code.");
      return;
    }
    setPhase("verifying");
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error === "too_many_attempts"
            ? "Too many attempts. Request a new code."
            : data.error === "code_expired"
              ? "That code expired. Request a new one."
              : "That code is not correct.",
        );
        setPhase("locked");
        return;
      }
      setNeedsSession(false);
      setOtpSent(false);
      setFeedback(null);
      await unlock();
    } catch {
      setError("Network error. Please try again.");
      setPhase("locked");
    }
  }

  function handlePrimary() {
    if (phase === "pending") {
      if (mockPending && reference) {
        void completeMock(reference);
      } else {
        void refreshPaymentStatus();
      }
      return;
    }
    if (needsSession && !otpSent) {
      void sendCode();
      return;
    }
    if (needsSession && otpSent) {
      void verifyAndUnlock();
      return;
    }
    void unlock();
  }

  async function report(reason: "already_taken" | "broker_commission") {
    setFeedback(null);
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId, phone, reason }),
    });
    if (res.ok) {
      setFeedback(
        reason === "already_taken"
          ? "Thanks — reported as taken. We'll verify and credit you if confirmed."
          : "Thanks — broker reported. We'll review and may ban the number.",
      );
    } else {
      setFeedback("Could not submit report right now.");
    }
  }

  if (status === "rented") {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700   ">
        This room has been rented. Contact unlocking is disabled.
      </div>
    );
  }

  if (status === "under_review") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800   ">
        This listing is under review. Unlock is paused until we verify it.
      </div>
    );
  }

  if (status === "expired") {
    return (
      <div className="rounded-2xl border border-border-strong bg-surface-muted p-4 text-sm font-medium text-secondary   ">
        This listing has expired.
      </div>
    );
  }

  if (contact) {
    const waNumber = toWhatsAppNumber(contact.landlordPhone);
    const waText = encodeURIComponent(
      `Hello ${contact.landlordName}, I found your room "${title}" on HomeLinka. Is it still available?`,
    );
    return (
      <div className="space-y-3 rounded-2xl border border-brand-100 bg-brand-50 p-4  ">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 ">
            Landlord unlocked
          </p>
          <p className="text-lg font-bold text-ink ">
            {contact.landlordName}
          </p>
          <a
            href={`tel:${contact.landlordPhone}`}
            className="text-base font-semibold text-brand-600 underline "
          >
            {contact.landlordPhone}
          </a>
        </div>

        <a
          href={`https://wa.me/${waNumber}?text=${waText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full rounded-xl bg-brand-500 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-600"
        >
          Chat on WhatsApp
        </a>

        {contact.directions && (
          <div className="rounded-xl bg-white/70 p-3 text-sm text-secondary  ">
            <p className="mb-0.5 text-xs font-semibold uppercase tracking-wide text-muted">
              Directions
            </p>
            {contact.directions}
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => void report("already_taken")}
            className="rounded-lg border border-border-strong bg-white px-3 py-1.5 text-xs font-semibold text-secondary hover:bg-surface-muted   "
          >
            Report: Already taken
          </button>
          <button
            type="button"
            onClick={() => void report("broker_commission")}
            className="rounded-lg border border-border-strong bg-white px-3 py-1.5 text-xs font-semibold text-secondary hover:bg-surface-muted   "
          >
            Report: Broker fee
          </button>
        </div>
        {feedback && (
          <p className="text-xs text-brand-600 ">
            {feedback}
          </p>
        )}
      </div>
    );
  }

  const busy =
    phase === "sending" || phase === "verifying" || phase === "unlocking";

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-white p-4 shadow-sm  ">
      <div className="rounded-xl bg-surface-muted p-4 text-center ">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Listed by {landlordFirstName}
        </p>
        <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-border-strong bg-white px-3 py-1.5 text-sm font-semibold text-secondary   ">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-4 w-4 text-brand-600 "
            aria-hidden="true"
          >
            <rect x="5" y="10" width="14" height="10" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
          Contact hidden
        </p>
        <p className="mt-2 text-[11px] text-muted">
          Unlock once to see the phone number and directions for this room.
        </p>
      </div>

      <div>
        <label
          htmlFor="phone"
          className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted"
        >
          Your phone number
        </label>
        <input
          id="phone"
          type="tel"
          inputMode="numeric"
          placeholder="0788 123 456"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (otpSent) {
              setOtpSent(false);
              setCode("");
              setFeedback(null);
            }
          }}
          disabled={busy}
          className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500 disabled:opacity-60  "
        />
      </div>

      {!needsSession && !otpSent && (
        <div>
          <label
            htmlFor="method"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted"
          >
            Pay with
          </label>
          <select
            id="method"
            value={method}
            onChange={(event) =>
              setMethod(event.target.value as "mtn_momo" | "airtel_money")
            }
            disabled={busy}
            className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-base outline-none focus:border-brand-500 disabled:opacity-60  "
          >
            <option value="mtn_momo">MTN MoMo</option>
            <option value="airtel_money">Airtel Money</option>
          </select>
        </div>
      )}

      {phase === "pending" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900   ">
          <p className="font-semibold">
            {mockPending ? "Demo payment pending" : "Waiting for MoMo approval"}
          </p>
          <p className="mt-1 text-xs">
            {mockPending
              ? "Demo mode is on. No real money is charged. Complete the simulated payment to view the contact."
              : "Approve the payment prompt on your phone. This page updates automatically."}
          </p>
          {reference && (
            <p className="mt-1 break-all text-[11px] opacity-80">
              Reference: {reference}
            </p>
          )}
        </div>
      )}

      {needsSession && otpSent && (
        <div>
          <label
            htmlFor="otp"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted"
          >
            6-digit SMS code
          </label>
          <input
            id="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            disabled={busy}
            className="w-full rounded-xl border border-border-strong px-3 py-2.5 text-center text-lg tracking-[0.4em] outline-none focus:border-brand-500 disabled:opacity-60  "
          />
        </div>
      )}

      {feedback && (
        <p className="text-sm text-brand-600 ">
          {feedback}
        </p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <p className="rounded-xl border border-border bg-surface-muted p-3 text-[11px] leading-relaxed text-secondary   ">
        If the room is already taken when you unlock, report it on this page.
        We will check and credit the 500 RWF unlock. You are not charged twice
        for the same room.
      </p>

      <button
        type="button"
        onClick={handlePrimary}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {busy ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            {phase === "sending"
              ? "Sending code…"
              : phase === "verifying"
                ? "Verifying code…"
                : "Waiting for MoMo confirmation…"}
          </>
        ) : phase === "pending" ? (
          mockPending ? "Complete demo payment" : "I have paid - check status"
        ) : needsSession && !otpSent ? (
          "Verify phone to unlock"
        ) : needsSession && otpSent ? (
          "Verify code & unlock"
        ) : freeCredits > 0 ? (
          `Unlock Free (${freeCredits} credit${freeCredits > 1 ? "s" : ""})`
        ) : (
          `Unlock landlord contact - ${UNLOCK_PRICE_RWF} RWF`
        )}
      </button>

      {needsSession && otpSent && (
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => void sendCode()}
            disabled={busy}
            className="font-semibold text-brand-600 underline disabled:opacity-60 "
          >
            Resend code
          </button>
          <button
            type="button"
            onClick={() => {
              setOtpSent(false);
              setCode("");
              setFeedback(null);
            }}
            disabled={busy}
            className="text-muted underline disabled:opacity-60"
          >
            Change number
          </button>
        </div>
      )}

      <p className="text-center text-[11px] text-muted">
        MTN MoMo / Airtel Money - you are never charged twice for the same room.
      </p>

      {needsSession && (
        <p className="text-center text-xs text-muted">
          Already unlocked with this number?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(pathname)}`}
            className="font-semibold text-brand-600 underline "
          >
            Restore access
          </Link>
        </p>
      )}
    </div>
  );
}
