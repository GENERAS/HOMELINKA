import type { Metadata } from "next";
import Link from "next/link";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Safety on HomeLinka",
  description:
    "Practical safety guidance for viewing rooms and avoiding misleading listings.",
};

const guidance = [
  {
    title: "Verify the room before travelling",
    body: "Confirm the room is still available through HomeLinka and agree on a viewing time before paying any money.",
  },
  {
    title: "Inspect in person where possible",
    body: "Check water, electricity, access, neighbours and the condition of the room before committing.",
  },
  {
    title: "Do not pay off-platform deposits blindly",
    body: "HomeLinka does not ask seekers to send holding fees to strangers. Report anyone who demands broker commission or hidden charges.",
  },
  {
    title: "Protect your account",
    body: "Use a phone number you control. Your unlocks are restored through phone verification, so keep that number active.",
  },
  {
    title: "Report misleading listings",
    body: "If a room is already taken or the contact behaves dishonestly, report it from the listing page after unlocking.",
  },
];

export default function SafetyPage() {
  return (
    <PublicPage>
      <h1 className="text-2xl font-bold text-ink">Safety on HomeLinka</h1>
      <p className="mt-1 text-sm text-muted">
        Simple checks that help you make a safer rental decision.
      </p>
      <ul className="mt-5 space-y-2">
        {guidance.map((item) => (
          <li
            key={item.title}
            className="rounded-xl border border-border bg-white p-4"
          >
            <h2 className="text-sm font-bold text-ink">{item.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-secondary">
              {item.body}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-secondary">
        Read the separate{" "}
        <Link
          href="/safety/verification"
          className="font-semibold text-brand-600 underline"
        >
          verification guide
        </Link>{" "}
        to understand each badge.
      </p>
    </PublicPage>
  );
}
