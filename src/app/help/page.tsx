import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { UNLOCK_PRICE_RWF } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Help centre",
  description:
    "How HomeLinka works for renters and landlords, including unlocks, verification and reporting.",
};

const FAQs = [
  {
    question: "What can I see before paying?",
    answer:
      "Photos, rent, deposit, advance, amenities, the room description and the approximate location are free. The 500 RWF unlock only reveals the landlord's phone number and private directions.",
  },
  {
    question: "How do I contact a landlord?",
    answer: `Open a room, verify your phone number, and pay ${UNLOCK_PRICE_RWF} RWF to reveal the landlord's phone and private directions. The contact stays in My Unlocks under the same phone number.`,
  },
  {
    question: "I paid before. Why can I not see the contact?",
    answer:
      "Verify the same phone number you used for the unlock. Go to My Unlocks and sign in with that number. We never ask you to pay twice for the same room.",
  },
  {
    question: "What do the verification labels mean?",
    answer:
      "Phone verified means the landlord confirmed that number. Identity checked means we reviewed identity details. Property checked means the room was confirmed. The date shows when the landlord last confirmed the room is still vacant.",
  },
  {
    question: "The room was already taken. What should I do?",
    answer:
      "Open the listing and report it as already taken. If the report is confirmed, the listing is hidden and your unlock is credited back for another room.",
  },
  {
    question: "Can a broker ask me for commission?",
    answer:
      "HomeLinka connects you directly with landlords. Report anyone who demands a broker commission or introduces hidden charges after you unlock.",
  },
  {
    question: "How long does a listing stay live?",
    answer:
      "Listings stay live for 14 days. Landlords confirm the room is still vacant to renew it. Unconfirmed listings are hidden so seekers see fresher options.",
  },
];

export default function HelpPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <h1 className="text-2xl font-bold text-ink ">
          Help centre
        </h1>
        <p className="mt-1 text-sm text-muted">
          Clear answers about unlocks, verification, payments and reporting.
        </p>

        <div className="mt-5 space-y-2">
          {FAQs.map((faq) => (
            <details
              key={faq.question}
              className="rounded-xl border border-border bg-white p-3  "
            >
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink ">
                {faq.question}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-secondary ">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Link
            href="/unlocks"
            className="rounded-xl bg-brand-500 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-brand-600"
          >
            Restore my unlocks
          </Link>
          <Link
            href="/list-property"
            className="rounded-xl border border-border-strong px-4 py-3 text-center text-sm font-semibold text-secondary hover:bg-surface-muted  "
          >
            List a property free
          </Link>
        </div>

        <p className="mt-5 rounded-xl bg-surface-muted p-3 text-xs text-muted ">
          Report unsafe or misleading listings from the listing page. Reports are
          reviewed by the moderation team.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
