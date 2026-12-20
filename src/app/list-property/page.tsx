import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PublicPage } from "@/components/public-page";
import { getEntryWorkspaces } from "@/lib/auth-entry";
import { authorizeOrganizationCreate, getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";
import { getStaffSession } from "@/lib/staff-auth";

export const metadata: Metadata = {
  title: "List a property",
  description: "Create a landlord account or sign in to list a property on HomeLinka.",
};

async function ListPropertyEntry() {
  const [phone, staffSession] = await Promise.all([getSeekerPhone(), getStaffSession()]);
  const next = encodeURIComponent("/landlord/properties/new");

  const context = phone ? await getLandlordContext(phone) : null;
  const activeMemberships = context?.memberships.filter((membership) => membership.status === "active") ?? [];
  const creatableMemberships = (
    await Promise.all(
      activeMemberships.map(async (membership) => ({
        membership,
        allowed: (await authorizeOrganizationCreate(phone ?? "", membership.organizationId, "properties.create")).allowed,
      })),
    )
  ).filter((item) => item.allowed).map((item) => item.membership);

  if (!phone && !staffSession) {
    return (
      <div className="rounded-2xl border border-border bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">For landlords</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">List your property on HomeLinka</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">Create a landlord account to publish a property, manage availability, and receive direct renter enquiries. Listing is reviewed before it becomes public.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-surface-muted p-4 text-sm text-secondary"><p className="font-semibold text-ink">Before you start</p><ul className="mt-2 space-y-1"><li>Phone verification is required.</li><li>Provide accurate location, price and photos.</li><li>Only advertise properties you own or are authorized to manage.</li></ul></div>
          <div className="rounded-xl bg-surface-muted p-4 text-sm text-secondary"><p className="font-semibold text-ink">What happens next</p><ul className="mt-2 space-y-1"><li>Create or sign in to your account.</li><li>Set up your landlord workspace.</li><li>Add property details and submit for review.</li></ul></div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={`/register?next=${next}`} className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Create landlord account</Link>
          <Link href={`/login?next=${next}`} className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">Already have an account? Sign in</Link>
        </div>
      </div>
    );
  }

  if (creatableMemberships.length === 1) {
    redirect(`/landlord/properties/new?organizationId=${encodeURIComponent(creatableMemberships[0].organizationId)}`);
  }
  if (creatableMemberships.length > 1) {
    redirect(`/auth/continue?next=${next}`);
  }

  if (staffSession) {
    const workspaces = await getEntryWorkspaces();
    const staffWorkspaces = workspaces.filter((item) => item.section === "staff");
    return (
      <div className="rounded-2xl border border-border bg-white p-5">
        <h1 className="text-2xl font-bold text-ink">List a property</h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">Staff accounts do not get landlord listing access automatically. {activeMemberships.length > 0 ? "Your landlord workspace does not currently have property-creation permission." : "Use an authorized landlord workspace, or open your staff workspace."}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {activeMemberships.length > 0 ? <Link href="/landlord" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Open landlord workspace</Link> : null}
          {staffWorkspaces[0] ? <Link href={staffWorkspaces[0].href} className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">Open {staffWorkspaces[0].label}</Link> : null}
          <Link href="/" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">Browse homes</Link>
        </div>
      </div>
    );
  }

  const hasLandlordWorkspace = Boolean(context && (context.roles.includes("landlord") || context.roles.includes("representative") || context.memberships.some((membership) => membership.status === "active" || membership.status === "invited")));
  if (!hasLandlordWorkspace) {
    return (
      <div className="rounded-2xl border border-border bg-white p-5">
        <h1 className="text-2xl font-bold text-ink">Create a landlord workspace</h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">Your account is signed in, but it does not have a landlord workspace yet. Create one to list and manage properties.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/landlord/onboarding?next=${next}`} className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Create landlord workspace</Link>
          <Link href="/account" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">Back to account</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <h1 className="text-2xl font-bold text-ink">Property creation not available</h1>
      <p className="mt-2 text-sm leading-relaxed text-secondary">Your landlord workspace was found, but this account does not have permission to create properties. Ask the owner to grant property-creation access.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/landlord" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Open landlord workspace</Link>
        <Link href="/account" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">Back to account</Link>
      </div>
    </div>
  );
}

export default function ListPropertyPage() {
  return (
    <PublicPage>
      <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl bg-surface-muted" />}>
        <ListPropertyEntry />
      </Suspense>
    </PublicPage>
  );
}
