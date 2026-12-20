import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthEntryForm } from "@/components/auth-entry-form";
import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a HomeLinka account with phone verification to save homes and keep contact unlocks.",
};

export default function RegisterPage() {
  return (
    <PublicPage>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface-muted" />}>
        <AuthEntryForm mode="register" />
      </Suspense>
      <p className="mt-4 text-sm text-secondary">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-600 underline">
          Sign in
        </Link>
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        Staff and administrator accounts are invitation-only and are not created
        here.
      </p>
    </PublicPage>
  );
}
