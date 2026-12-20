"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { REPORT_CATEGORIES } from "@/lib/renter";

import { buttonClass, inputClass } from "../ui";

export function ReportForm({
  candidates,
  initialListing,
}: {
  candidates: { id: string; title: string }[];
  initialListing: string;
}) {
  const router = useRouter();
  const [listingId, setListingId] = useState(
    candidates.some((item) => item.id === initialListing)
      ? initialListing
      : candidates[0]?.id ?? "",
  );
  const [category, setCategory] = useState("inaccurate_listing");
  const [details, setDetails] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!listingId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          category,
          details,
          evidence: evidence || undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setError(
          data.error === "must_unlock"
            ? "Unlock the landlord contact before reporting a contact issue."
            : "Could not submit this report. Check the details and try again.",
        );
        return;
      }
      setMessage("Report submitted. We will review it and keep you updated.");
      setDetails("");
      setEvidence("");
      router.refresh();
    } catch {
      setError("Could not submit this report. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs font-bold text-[#5C6964]">
          Property
        </span>
        <select
          value={listingId}
          onChange={(event) => setListingId(event.target.value)}
          className={inputClass}
          required
        >
          {candidates.length === 0 && (
            <option value="">Save or unlock a property first</option>
          )}
          {candidates.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-[#5C6964]">
          What went wrong?
        </span>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className={inputClass}
        >
          {REPORT_CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-[#5C6964]">
          Details
        </span>
        <textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          maxLength={3000}
          rows={4}
          placeholder="Tell us what happened, when, and who you spoke to."
          className={inputClass}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-[#5C6964]">
          Photo or evidence link (optional)
        </span>
        <input
          value={evidence}
          onChange={(event) => setEvidence(event.target.value)}
          maxLength={600}
          placeholder="https://…"
          className={inputClass}
        />
      </label>

      {error && (
        <p className="rounded-xl bg-[#FDECE8] px-3 py-2 text-xs font-semibold text-[#B83824]">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-xl bg-[#E8F5F2] px-3 py-2 text-xs font-semibold text-[#05584F]">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !listingId}
        className={buttonClass}
      >
        {busy ? "Submitting…" : "Submit report"}
      </button>
      <p className="text-[11px] text-[#9AA5A0]">
        Reports are private. False reports may affect your account.
      </p>
    </form>
  );
}
