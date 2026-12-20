"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  RENTER_CONTACT_METHODS,
  RENTER_LANGUAGES,
  safeJson,
} from "@/lib/renter";
import { PROPERTY_TYPES } from "@/lib/listings";

import { Card, buttonClass, inputClass } from "../ui";

type RentalPreferences = {
  budgetMin?: string;
  budgetMax?: string;
  moveIn?: string;
  propertyType?: string;
  bedrooms?: string;
  areas?: string;
  notes?: string;
};

const LANGUAGE_LABELS: Record<string, string> = {
  rw: "Kinyarwanda",
  en: "English",
  fr: "French",
};

const CONTACT_LABELS: Record<string, string> = {
  phone: "Phone call",
  email: "Email",
  whatsapp: "WhatsApp",
};

export function ProfileForm({
  phone,
  fullName,
  email,
  photoUrl,
  language,
  contactPreference,
  rentalPreferences,
}: {
  phone: string;
  fullName: string;
  email: string;
  photoUrl: string;
  language: string;
  contactPreference: string;
  rentalPreferences: string | null;
}) {
  const router = useRouter();
  const initial = safeJson<RentalPreferences>(rentalPreferences, {});
  const [form, setForm] = useState({
    fullName,
    email,
    photoUrl,
    language,
    contactPreference,
  });
  const [prefs, setPrefs] = useState<RentalPreferences>({
    budgetMin: initial.budgetMin ?? "",
    budgetMax: initial.budgetMax ?? "",
    moveIn: initial.moveIn ?? "",
    propertyType: initial.propertyType ?? "",
    bedrooms: initial.bedrooms ?? "",
    areas: initial.areas ?? "",
    notes: initial.notes ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/renter/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          profilePhotoUrl: form.photoUrl,
          preferredLanguage: form.language,
          contactPreference: form.contactPreference,
          rentalPreferences: prefs,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setError(
          data.error === "invalid_email"
            ? "Enter a valid email address."
            : data.error === "invalid_photo_url"
              ? "Photo URL must start with http:// or https://."
              : "Could not save your profile. Check the fields and try again.",
        );
        return;
      }
      setMessage("Profile saved.");
      router.refresh();
    } catch {
      setError("Could not save your profile. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-2">
      <Card>
        <h2 className="text-sm font-black text-[#26332F]">
          Personal details
        </h2>
        <div className="mt-3 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">
              Full name
            </span>
            <input
              value={form.fullName}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  fullName: event.target.value,
                }))
              }
              maxLength={120}
              placeholder="Your name"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">
              Phone number
            </span>
            <input value={phone} readOnly disabled className={inputClass} />
            <span className="mt-1 block text-[11px] text-[#9AA5A0]">
              Your phone is your sign-in identity and cannot be changed here.
            </span>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">
              Email
            </span>
            <input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  email: event.target.value,
                }))
              }
              maxLength={160}
              placeholder="you@example.com"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">
              Profile photo URL
            </span>
            <input
              value={form.photoUrl}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  photoUrl: event.target.value,
                }))
              }
              maxLength={500}
              placeholder="https://…"
              className={inputClass}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#5C6964]">
                Language
              </span>
              <select
                value={form.language}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    language: event.target.value,
                  }))
                }
                className={inputClass}
              >
                {RENTER_LANGUAGES.map((value) => (
                  <option key={value} value={value}>
                    {LANGUAGE_LABELS[value] ?? value}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#5C6964]">
                Preferred contact
              </span>
              <select
                value={form.contactPreference}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    contactPreference: event.target.value,
                  }))
                }
                className={inputClass}
              >
                {RENTER_CONTACT_METHODS.map((value) => (
                  <option key={value} value={value}>
                    {CONTACT_LABELS[value] ?? value}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-black text-[#26332F]">
          What you are looking for
        </h2>
        <div className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#5C6964]">
                Budget from (RWF)
              </span>
              <input
                inputMode="numeric"
                value={prefs.budgetMin}
                onChange={(event) =>
                  setPrefs((current) => ({
                    ...current,
                    budgetMin: event.target.value.replace(/\D/g, "").slice(0, 8),
                  }))
                }
                placeholder="50000"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#5C6964]">
                Budget up to (RWF)
              </span>
              <input
                inputMode="numeric"
                value={prefs.budgetMax}
                onChange={(event) =>
                  setPrefs((current) => ({
                    ...current,
                    budgetMax: event.target.value.replace(/\D/g, "").slice(0, 8),
                  }))
                }
                placeholder="200000"
                className={inputClass}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#5C6964]">
                Property type
              </span>
              <select
                value={prefs.propertyType}
                onChange={(event) =>
                  setPrefs((current) => ({
                    ...current,
                    propertyType: event.target.value,
                  }))
                }
                className={inputClass}
              >
                <option value="">No preference</option>
                {PROPERTY_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#5C6964]">
                Bedrooms
              </span>
              <select
                value={prefs.bedrooms}
                onChange={(event) =>
                  setPrefs((current) => ({
                    ...current,
                    bedrooms: event.target.value,
                  }))
                }
                className={inputClass}
              >
                <option value="">Any</option>
                {[1, 2, 3, 4].map((count) => (
                  <option key={count} value={String(count)}>
                    {count}+
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">
              Preferred areas
            </span>
            <input
              value={prefs.areas}
              onChange={(event) =>
                setPrefs((current) => ({
                  ...current,
                  areas: event.target.value,
                }))
              }
              maxLength={200}
              placeholder="e.g. Kicukiro, Remera, Kimironko"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">
              Move-in timeframe
            </span>
            <input
              value={prefs.moveIn}
              onChange={(event) =>
                setPrefs((current) => ({
                  ...current,
                  moveIn: event.target.value,
                }))
              }
              maxLength={80}
              placeholder="e.g. Within 2 months"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#5C6964]">
              Notes for your search
            </span>
            <textarea
              value={prefs.notes}
              onChange={(event) =>
                setPrefs((current) => ({
                  ...current,
                  notes: event.target.value,
                }))
              }
              maxLength={500}
              rows={3}
              placeholder="Anything important, e.g. quiet area, near bus route"
              className={inputClass}
            />
          </label>
        </div>
      </Card>

      <div className="lg:col-span-2">
        {error && (
          <p className="mb-2 rounded-xl bg-[#FDECE8] px-3 py-2 text-xs font-semibold text-[#B83824]">
            {error}
          </p>
        )}
        {message && (
          <p className="mb-2 rounded-xl bg-[#E8F5F2] px-3 py-2 text-xs font-semibold text-[#05584F]">
            {message}
          </p>
        )}
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
