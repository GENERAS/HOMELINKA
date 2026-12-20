import type { Metadata } from "next";
import Link from "next/link";

import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Contact",
  description: "Find help and support routes for HomeLinka renters and landlords.",
};

const routes = [
  {
    href: "/help",
    title: "Help centre",
    body: "Answers about unlocks, restoring access, verification labels and reporting.",
  },
  {
    href: "/faq",
    title: "Frequently asked questions",
    body: "Short answers to the questions we receive most often.",
  },
  {
    href: "/safety",
    title: "Safety guidance",
    body: "How to inspect a room and avoid misleading listings or hidden charges.",
  },
  {
    href: "/for-landlords",
    title: "Landlord information",
    body: "How to list a room and keep availability current.",
  },
];

export default function ContactPage() {
  return (
    <PublicPage>
      <h1 className="text-2xl font-bold text-ink">Contact and support</h1>
      <p className="mt-1 text-sm text-muted">
        Use the route that matches your issue. For a specific room, report it
        from the listing page after you unlock it.
      </p>
      <div className="mt-5 space-y-2">
        {routes.map((route) => (
          <Link
            key={route.href}
            href={route.href}
            className="block min-h-14 rounded-xl border border-border bg-white p-4 hover:border-brand-500"
          >
            <span className="block text-sm font-bold text-ink">
              {route.title}
            </span>
            <span className="mt-1 block text-sm text-secondary">
              {route.body}
            </span>
          </Link>
        ))}
      </div>
    </PublicPage>
  );
}
