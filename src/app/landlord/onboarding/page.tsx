"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

const ACCOUNT_TYPES = [
  { value: "owner", label: "I own the property" },
  { value: "organization", label: "Property management organization" },
];

const FIELD =
  "mt-1 w-full rounded-lg border border-[#D7DEDA] px-3 py-2.5 text-sm outline-none focus:border-[#087E73]";
const LABEL = "block text-xs font-bold text-[#26332F]";

export default function LandlordOnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [accountType, setAccountType] = useState("owner");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/landlord/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.get("fullName"),
          email: form.get("email"),
          accountType,
          organizationName: form.get("organizationName"),
          preferredLanguage: form.get("preferredLanguage"),
          contactPreference: form.get("contactPreference"),
          termsAccepted: form.get("termsAccepted") === "on",
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (data?.error === "phone_unverified") {
          setError("Verify your phone first, then return to this page.");
        } else {
          setError(
            data?.error === "terms_required"
              ? "Accept the landlord terms to continue."
              : data?.error === "organization_name_required"
                ? "Enter your organization name."
                : "Could not complete onboarding.",
          );
        }
        return;
      }
      const next = searchParams.get("next");
      const destination =
        next && next.startsWith("/") && !next.startsWith("//") ? next : "/landlord";
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-10">
      <div className="w-full max-w-lg">
        <Link href="/" className="mb-6 flex justify-center">
          <Image
            src="/homelinka-logo.png"
            alt="HomeLinka"
            width={465}
            height={112}
            className="h-8 w-auto"
            priority
          />
        </Link>
        <div className="rounded-xl border border-[#E5EAE7] bg-white p-5 shadow-[0_1px_2px_rgba(38,51,47,0.04)] sm:p-6">
          <h1 className="text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
            Set up your landlord account
          </h1>
          <p className="mt-1 text-xs text-[#78847F]">
            Phone verification is required. Ownership is a declaration until our
            verification team checks your evidence.
          </p>
          <form onSubmit={submit} className="mt-5 space-y-3">
            <label className={LABEL}>
              Full name
              <input name="fullName" required minLength={2} className={FIELD} />
            </label>
            <label className={LABEL}>
              Email (optional)
              <input name="email" type="email" className={FIELD} />
            </label>
            <fieldset>
              <legend className={LABEL}>Account type</legend>
              <div className="mt-1.5 space-y-1.5">
                {ACCOUNT_TYPES.map((item) => (
                  <label
                    key={item.value}
                    className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${
                      accountType === item.value
                        ? "border-[#087E73] bg-[#F3FAF8] text-[#05584F]"
                        : "border-[#E5EAE7] text-[#5C6964]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value={item.value}
                      checked={accountType === item.value}
                      onChange={() => setAccountType(item.value)}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>
            {accountType === "organization" && (
              <label className={LABEL}>
                Organization name
                <input name="organizationName" required className={FIELD} />
              </label>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={LABEL}>
                Preferred language
                <select name="preferredLanguage" defaultValue="rw" className={FIELD}>
                  <option value="rw">Kinyarwanda</option>
                  <option value="en">English</option>
                  <option value="fr">French</option>
                </select>
              </label>
              <label className={LABEL}>
                Contact preference
                <select name="contactPreference" defaultValue="phone" className={FIELD}>
                  <option value="phone">Phone</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                </select>
              </label>
            </div>
            <label className="flex items-start gap-2 rounded-lg border border-[#E5EAE7] bg-[#FAFBFA] p-3 text-[11px] text-[#5C6964]">
              <input name="termsAccepted" type="checkbox" required className="mt-0.5" />
              <span>
                I accept the landlord terms, listing rules and privacy notice. I
                confirm I have permission to advertise any property I submit.
              </span>
            </label>
            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
                <p>{error}</p>
                {error.includes("Verify your phone") && (
                  <Link href="/account" className="mt-1 inline-block font-bold underline">
                    Go to account verification
                  </Link>
                )}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="min-h-10 w-full rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
            >
              {loading ? "Saving..." : "Continue to dashboard"}
            </button>
          </form>
        </div>
        <p className="mt-3 text-center text-[11px] text-[#9AA5A0]">
          You can update these details later from your account.
        </p>
      </div>
    </main>
  );
}
