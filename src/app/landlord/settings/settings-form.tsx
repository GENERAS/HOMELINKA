"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const FIELD =
  "min-h-10 w-full rounded-lg border border-[#D7DEDA] px-3 py-2 text-sm outline-none focus:border-[#087E73]";
const LABEL = "text-[11px] font-bold text-[#5C6964]";

export function SettingsForm({
  fullName,
  email,
  preferredLanguage,
  contactPreference,
}: {
  fullName: string;
  email: string;
  preferredLanguage: string;
  contactPreference: string;
}) {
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
      const response = await fetch("/api/landlord/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: data.get("fullName"),
          email: data.get("email"),
          preferredLanguage: data.get("preferredLanguage"),
          contactPreference: data.get("contactPreference"),
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(
          payload?.error === "invalid_email"
            ? "Enter a valid email address."
            : "Your settings could not be saved.",
        );
        return;
      }
      setMessage("Settings saved.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className={LABEL}>
            Full name
          </label>
          <input
            id="fullName"
            name="fullName"
            defaultValue={fullName}
            required
            minLength={2}
            maxLength={120}
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="email" className={LABEL}>
            Email (optional)
          </label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={email}
            maxLength={200}
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="preferredLanguage" className={LABEL}>
            Preferred language
          </label>
          <select
            id="preferredLanguage"
            name="preferredLanguage"
            defaultValue={preferredLanguage}
            className={FIELD}
          >
            <option value="rw">Kinyarwanda</option>
            <option value="en">English</option>
            <option value="fr">French</option>
          </select>
        </div>
        <div>
          <label htmlFor="contactPreference" className={LABEL}>
            Contact preference
          </label>
          <select
            id="contactPreference"
            name="contactPreference"
            defaultValue={contactPreference}
            className={FIELD}
          >
            <option value="phone">Phone call</option>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
        </div>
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
        {pending ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}
