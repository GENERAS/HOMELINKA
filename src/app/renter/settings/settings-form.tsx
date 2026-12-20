"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  type NotificationPreferences,
  safeJson,
} from "@/lib/renter";

import { Card, buttonClass } from "../ui";

const PREF_LABELS: { key: keyof NotificationPreferences; label: string; hint: string }[] = [
  {
    key: "newListings",
    label: "New matching homes",
    hint: "Alerts from your saved searches.",
  },
  {
    key: "savedChanges",
    label: "Saved home updates",
    hint: "Price drops, status changes and availability.",
  },
  {
    key: "priceChanges",
    label: "Price changes",
    hint: "When a home on your shortlist changes rent.",
  },
  {
    key: "unlocks",
    label: "Contact unlocks",
    hint: "Receipts and contact details after unlocking.",
  },
  {
    key: "payments",
    label: "Payments",
    hint: "Payment confirmations and refund updates.",
  },
  {
    key: "support",
    label: "Support and reports",
    hint: "Updates about reports and account requests.",
  },
  {
    key: "security",
    label: "Security",
    hint: "Sign-in and account security notices.",
  },
];

export function SettingsForm({
  notificationPreferences,
}: {
  notificationPreferences: string | null;
}) {
  const router = useRouter();
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => ({
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...safeJson<Partial<NotificationPreferences>>(notificationPreferences, {}),
  }));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/renter/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationPreferences: prefs }),
      });
      setMessage(
        response.ok
          ? "Notification settings saved."
          : "Could not save notification settings.",
      );
      if (response.ok) router.refresh();
    } catch {
      setMessage("Could not save notification settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="text-sm font-black text-[#26332F]">
        Notification preferences
      </h2>
      <p className="mt-1 text-xs text-[#78847F]">
        Choose what we tell you about. Security notices cannot be fully disabled
        for account safety.
      </p>
      <ul className="mt-3 divide-y divide-[#F1F4F2]">
        {PREF_LABELS.map((item) => (
          <li key={item.key} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#26332F]">{item.label}</p>
              <p className="text-[11px] text-[#78847F]">{item.hint}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs[item.key]}
              aria-label={item.label}
              disabled={item.key === "security"}
              onClick={() =>
                setPrefs((current) => ({
                  ...current,
                  [item.key]: !current[item.key],
                }))
              }
              className={
                "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 " +
                (prefs[item.key] ? "bg-[#087E73]" : "bg-[#D9E2DD]")
              }
            >
              <span
                className={
                  "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " +
                  (prefs[item.key] ? "left-[22px]" : "left-0.5")
                }
              />
            </button>
          </li>
        ))}
      </ul>
      {message && (
        <p className="mt-2 text-xs font-semibold text-[#5C6964]">{message}</p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className={buttonClass + " mt-3"}
      >
        {busy ? "Saving…" : "Save preferences"}
      </button>
    </Card>
  );
}

export function AccountActions({
  requests,
}: {
  requests: { id: string; type: string; status: string; createdAt: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function request(type: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(type);
    setMessage(null);
    try {
      const response = await fetch("/api/renter/account-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        pending?: boolean;
        error?: string;
      };
      setMessage(
        response.ok
          ? data.pending
            ? "You already have a pending request of this type."
            : "Request received. Support will contact you."
          : "Could not submit that request.",
      );
      if (response.ok) router.refresh();
    } catch {
      setMessage("Could not submit that request.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <h2 className="text-sm font-black text-[#26332F]">Data & account</h2>
      <p className="mt-1 text-xs leading-5 text-[#78847F]">
        These requests are reviewed by support. Your data is not deleted
        immediately.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => request("export_data")}
          disabled={busy === "export_data"}
          className="min-h-10 rounded-xl border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
        >
          Request my data
        </button>
        <button
          type="button"
          onClick={() => request("correct_data")}
          disabled={busy === "correct_data"}
          className="min-h-10 rounded-xl border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
        >
          Request a correction
        </button>
        <button
          type="button"
          onClick={() =>
            request(
              "deactivate",
              "Deactivate your renter account? You can reactivate by contacting support.",
            )
          }
          disabled={busy === "deactivate"}
          className="min-h-10 rounded-xl border border-[#D9E2DD] bg-white px-3 text-xs font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
        >
          Deactivate account
        </button>
        <button
          type="button"
          onClick={() =>
            request(
              "delete_account",
              "Request permanent deletion of your renter account and data?",
            )
          }
          disabled={busy === "delete_account"}
          className="min-h-10 rounded-xl border border-[#F2B8AE] bg-[#FDECE8] px-3 text-xs font-bold text-[#B83824] hover:border-[#B83824] disabled:opacity-60"
        >
          Request account deletion
        </button>
      </div>
      {message && (
        <p className="mt-2 text-xs font-semibold text-[#5C6964]">{message}</p>
      )}
      {requests.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-[#F1F4F2] pt-2">
          {requests.map((item) => (
            <li key={item.id} className="text-[11px] text-[#78847F]">
              <span className="font-bold text-[#26332F]">
                {item.type.replaceAll("_", " ")}
              </span>{" "}
              · {item.status} · {item.createdAt.slice(0, 10)}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
