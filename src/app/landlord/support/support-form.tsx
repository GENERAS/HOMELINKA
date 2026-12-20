"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const CATEGORIES = [
  { value: "general", label: "General question" },
  { value: "listing", label: "Listing issue" },
  { value: "payment", label: "Payment or unlock" },
  { value: "account", label: "Account access" },
  { value: "verification", label: "Verification" },
  { value: "appeal", label: "Appeal a decision" },
  { value: "technical", label: "Technical problem" },
] as const;

const ERRORS: Record<string, string> = {
  invalid_category: "Choose a valid category.",
  invalid_subject: "Add a subject with at least 4 characters.",
  description_too_short: "Describe the issue in at least 20 characters.",
  forbidden: "That listing is not available to your account.",
  phone_unverified: "Verify your phone number before contacting support.",
};

type ListingOption = { id: string; title: string };

export function SupportForm({
  listings,
  defaultListingId,
  defaultCategory,
}: {
  listings: ListingOption[];
  defaultListingId: string;
  defaultCategory: string;
}) {
  const router = useRouter();
  const [category, setCategory] = useState(defaultCategory || "general");
  const [listingId, setListingId] = useState(defaultListingId);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [ticketNumber, setTicketNumber] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setTicketNumber("");
    const response = await fetch("/api/landlord/support", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        category,
        listingId: listingId || undefined,
        subject,
        description,
      }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      ticketNumber?: string;
    };
    setPending(false);
    if (!response.ok) {
      setError(ERRORS[data.error ?? ""] ?? "Could not send your request.");
      return;
    }
    setSubject("");
    setDescription("");
    setTicketNumber(data.ticketNumber ?? "");
    setListingId("");
    setCategory("general");
    router.refresh();
  }

  return (
    <section aria-labelledby="support-form-title">
      <h2 id="support-form-title" className="text-sm font-black text-[#26332F]">
        New request
      </h2>
      <form
        onSubmit={submit}
        className="mt-3 grid gap-3 rounded-xl border border-[#E5EAE7] bg-white p-4"
      >
        <label className="grid gap-1 text-xs font-bold text-[#26332F]">
          What do you need help with?
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="min-h-10 rounded-lg border border-[#D7DEDA] bg-white px-3 text-sm font-normal outline-none focus:border-[#087E73]"
          >
            {CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-xs font-bold text-[#26332F]">
          Related listing (optional)
          <select
            value={listingId}
            onChange={(event) => setListingId(event.target.value)}
            className="min-h-10 rounded-lg border border-[#D7DEDA] bg-white px-3 text-sm font-normal outline-none focus:border-[#087E73]"
          >
            <option value="">No specific listing</option>
            {listings.map((listing) => (
              <option key={listing.id} value={listing.id}>
                {listing.title}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-xs font-bold text-[#26332F]">
          Subject
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            required
            minLength={4}
            maxLength={160}
            className="min-h-10 rounded-lg border border-[#D7DEDA] px-3 text-sm font-normal outline-none focus:border-[#087E73]"
            placeholder="Short summary of the issue"
          />
        </label>

        <label className="grid gap-1 text-xs font-bold text-[#26332F]">
          Details
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            required
            minLength={20}
            maxLength={4000}
            rows={6}
            className="rounded-lg border border-[#D7DEDA] px-3 py-2 text-sm font-normal outline-none focus:border-[#087E73]"
            placeholder="Tell us what happened and what you need us to check."
          />
        </label>

        {error && (
          <p role="alert" className="text-xs font-bold text-[#B42318]">
            {error}
          </p>
        )}
        {ticketNumber && (
          <p role="status" className="text-xs font-bold text-emerald-700">
            Request sent. Your ticket number is {ticketNumber}.
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#087E73] px-4 text-sm font-bold text-white hover:bg-[#066B62] disabled:opacity-60"
        >
          {pending ? "Sending..." : "Send request"}
        </button>
      </form>
    </section>
  );
}
