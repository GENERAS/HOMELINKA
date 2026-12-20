import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PublicPage } from "@/components/public-page";
import {
  getEntryWorkspaces,
  normalizeEntryNext,
  type EntryWorkspace,
} from "@/lib/auth-entry";

export const metadata: Metadata = {
  title: "Continue",
  robots: { index: false, follow: false },
};

function WorkspaceList({
  workspaces,
  title,
  description,
}: {
  workspaces: EntryWorkspace[];
  title: string;
  description: string;
}) {
  if (workspaces.length === 0) return null;

  return (
    <section className="mt-5">
      <h2 className="text-base font-bold text-ink">{title}</h2>
      <p className="mt-1 text-sm text-muted">{description}</p>
      <div className="mt-3 space-y-2">
        {workspaces.map((workspace) => (
          <Link
            key={workspace.href}
            href={workspace.href}
            className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border bg-white px-4 py-3 hover:border-brand-500"
          >
            <span>
              <span className="block text-sm font-semibold text-ink">
                {workspace.label}
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                {workspace.description}
              </span>
            </span>
            <span aria-hidden="true" className="text-brand-600">
              Continue
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

async function WorkspaceContinuation({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const workspaces = await getEntryWorkspaces();
  const target = normalizeEntryNext(
    next,
    workspaces.map((workspace) => workspace.href),
  );

  if (target) redirect(target);
  if (workspaces.length === 1) redirect(workspaces[0].href);

  if (workspaces.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-white p-5">
        <h1 className="text-xl font-bold text-ink">No workspace available</h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Your phone number is verified, but no workspace is available yet. You
          can browse homes freely or start a landlord portfolio.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Browse homes
          </Link>
          <Link
            href="/landlord/onboarding"
            className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted"
          >
            Start a portfolio
          </Link>
        </div>
      </div>
    );
  }

  const personal = workspaces.filter((item) => item.section === "personal");
  const staff = workspaces.filter((item) => item.section === "staff");

  return (
    <div>
      <h1 className="text-xl font-bold text-ink">Choose where to continue</h1>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        These workspaces come from your account permissions. Select the one you
        want to open.
      </p>
      {next && (
        <p className="mt-3 rounded-xl bg-surface-muted px-3 py-2 text-xs text-secondary">
          The requested destination is not available for this account.
        </p>
      )}
      <WorkspaceList
        workspaces={personal}
        title="Your spaces"
        description="Areas connected to your phone number."
      />
      <WorkspaceList
        workspaces={staff}
        title="Staff workspaces"
        description="Available only where your staff permissions allow it."
      />
    </div>
  );
}

export default function ContinuePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <PublicPage>
      <Suspense
        fallback={
          <div className="h-56 animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <WorkspaceContinuation searchParams={searchParams} />
      </Suspense>
    </PublicPage>
  );
}
