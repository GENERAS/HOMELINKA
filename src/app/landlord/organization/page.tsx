import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import {
  landlordMemberships,
  landlordOrganizations,
  listings,
} from "@/db/schema";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import {
  Panel,
  StatStrip,
  formatDate,
  statusTone,
} from "@/components/landlord/ui";

import { OrganizationForm } from "./organization-form";

async function OrganizationProfile() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");

  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");
  const ownerMembership = context.memberships.find(
    (membership) =>
      membership.role === "owner" &&
      membership.status === "active" &&
      membership.organizationStatus === "active",
  );
  const organization = ownerMembership ?? context.memberships[0];
  if (!organization) redirect("/landlord/onboarding");

  const [organizationRow, memberRows, listingRows] = await Promise.all([
    db.query.landlordOrganizations.findFirst({
      where: eq(landlordOrganizations.id, organization.organizationId),
    }),
    db
      .select({ n: count() })
      .from(landlordMemberships)
      .where(
        eq(landlordMemberships.organizationId, organization.organizationId),
      ),
    db
      .select({ n: count() })
      .from(listings)
      .where(eq(listings.organizationId, organization.organizationId)),
  ]);

  const memberCount = Number(memberRows[0]?.n ?? 0);
  const listingCount = Number(listingRows[0]?.n ?? 0);

  return (
    <main className="mx-auto w-full max-w-[1000px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Account
        </p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
          Organization profile
        </h1>
        <p className="mt-0.5 text-xs text-[#78847F]">
          Your rental business identity on HomeLinka.
        </p>
      </div>

      <StatStrip
        items={[
          { label: "Team members", value: memberCount },
          { label: "Properties", value: listingCount },
          {
            label: "Status",
            value: organizationRow?.status ?? "active",
          },
          {
            label: "Created",
            value: formatDate(organizationRow?.createdAt),
          },
        ]}
      />

      <div className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel
          title="Organization details"
          description="How your portfolio is identified."
        >
          <dl className="space-y-1.5 text-xs">
            {[
              ["Name", organizationRow?.name ?? organization.organizationName],
              ["Owner", context.user.fullName ?? "Account owner"],
              ["Owner phone", context.user.phoneNumber],
              ["Account status", organizationRow?.status ?? "active"],
              ["Created", formatDate(organizationRow?.createdAt)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-[#78847F]">{label}</dt>
                <dd className="text-right font-semibold capitalize text-[#26332F]">
                  {String(value)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${statusTone(
                organizationRow?.status ?? "active",
              )}`}
            >
              {organizationRow?.status ?? "active"}
            </span>
            {context.roles.map((role) => (
              <span
                key={role}
                className="inline-flex items-center rounded-full border border-[#E5EAE7] bg-[#F7F8F7] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#5C6964]"
              >
                {role}
              </span>
            ))}
          </div>
        </Panel>

        <Panel
          title="Organization name"
          description={
            ownerMembership
              ? "Only the owner can change the organization name."
              : "Only the organization owner can change this name."
          }
        >
          {ownerMembership ? (
            <OrganizationForm
              name={organizationRow?.name ?? organization.organizationName}
            />
          ) : (
            <p className="text-xs text-[#78847F]">
              You are a representative in this organization. Ask the owner to
              update organization details.
            </p>
          )}
        </Panel>
      </div>

      <Panel
        title="Trust and policies"
        description="Keep your business identity and listings credible."
      >
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            {
              href: "/landlord/verification",
              title: "Verification",
              body: "Identity, phone, and property checks.",
            },
            {
              href: "/landlord/trust",
              title: "Trust profile",
              body: "What renters can trust about your listings.",
            },
            {
              href: "/landlord/terms",
              title: "Terms & policies",
              body: "Accepted versions and required updates.",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-[#E5EAE7] p-3 hover:border-[#A9DCD3] hover:bg-[#FAFBFA]"
            >
              <p className="text-xs font-black text-[#26332F]">{item.title}</p>
              <p className="mt-0.5 text-[11px] text-[#78847F]">{item.body}</p>
            </Link>
          ))}
        </div>
      </Panel>
    </main>
  );
}

export default function OrganizationProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1000px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-20 animate-pulse rounded-xl bg-[#E5EAE7]" />
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <OrganizationProfile />
    </Suspense>
  );
}
