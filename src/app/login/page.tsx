import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthEntryForm } from "@/components/auth-entry-form";
import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in or create a HomeLinka account with your phone number. No role selection is required.",
};

export default function LoginPage() {
  return (
    <PublicPage>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface-muted" />}>
        <AuthEntryForm mode="login" />
      </Suspense>
      <div className="mt-4 rounded-xl border border-border bg-white p-4 text-sm text-secondary">
        <p className="font-semibold text-ink">Already have unlocks?</p>
        <p className="mt-1">
          Sign in with the same phone number and open{" "}
          <Link href="/unlocks" className="font-semibold text-brand-600 underline">
            My unlocks
          </Link>
          . You will never be charged twice for the same room.
        </p>
        <p className="mt-3">
          Staff members use the{" "}
          <Link
            href="/admin/login?next=%2Fauth%2Fcontinue"
            className="font-semibold text-brand-600 underline"
          >
            staff sign-in
          </Link>
          . Invitations are required for staff access.
        </p>
      </div>
      <p className="mt-4 text-sm text-secondary">
        New to HomeLinka?{" "}
        <Link href="/register" className="font-semibold text-brand-600 underline">
          Create an account
        </Link>
      </p>
    </PublicPage>
  );
}
