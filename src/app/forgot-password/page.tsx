import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthEntryForm } from "@/components/auth-entry-form";
import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = {
  title: "Recover access",
  description:
    "Restore HomeLinka access by verifying the phone number linked to your account.",
};

export default function ForgotPasswordPage() {
  return (
    <PublicPage>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface-muted" />}>
        <AuthEntryForm mode="recover" />
      </Suspense>
      <p className="mt-4 text-sm text-secondary">
        Remembered your access?{" "}
        <Link href="/login" className="font-semibold text-brand-600 underline">
          Sign in
        </Link>
      </p>
    </PublicPage>
  );
}
