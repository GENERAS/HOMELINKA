import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { termsAcceptances } from "@/db/schema";
import {
  LANDLORD_LISTING_RULES_VERSION,
  LANDLORD_PRIVACY_VERSION,
  LANDLORD_TERMS_VERSION,
} from "@/lib/landlord";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Panel, formatDate } from "@/components/landlord/ui";

const DOCUMENTS = [
  {
    type: "landlord_terms",
    title: "Landlord terms",
    version: LANDLORD_TERMS_VERSION,
    body: "Your responsibilities when listing a home, communicating with seekers, and keeping information accurate.",
    href: "/terms",
  },
  {
    type: "listing_rules",
    title: "Listing rules",
    version: LANDLORD_LISTING_RULES_VERSION,
    body: "Rules against fake listings, broker fees, duplicate posts, and misleading photos or costs.",
    href: "/terms",
  },
  {
    type: "privacy_notice",
    title: "Privacy notice",
    version: LANDLORD_PRIVACY_VERSION,
    body: "What we store, who can see your contact details, and how seeker privacy is protected.",
    href: "/privacy",
  },
];

async function TermsPage() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");

  const accepted = await db
    .select()
    .from(termsAcceptances)
    .where(eq(termsAcceptances.userId, context.user.id))
    .orderBy(desc(termsAcceptances.acceptedAt));
  const latest = new Map<string, (typeof accepted)[number]>();
  for (const row of accepted) {
    if (!latest.has(row.documentType)) latest.set(row.documentType, row);
  }

  return (
    <main className="mx-auto w-full max-w-[1000px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
          Account
        </p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
          Terms and privacy
        </h1>
        <p className="mt-0.5 max-w-2xl text-xs text-[#78847F]">
          These are the documents attached to your landlord account. New
          submissions require the current versions.
        </p>
      </div>

      <Panel>
        <div className="grid gap-2">
          {DOCUMENTS.map((document) => {
            const record = latest.get(document.type);
            const current = record?.documentVersion === document.version;
            return (
              <article
                key={document.type}
                className="rounded-lg border border-[#E5EAE7] p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-black text-[#26332F]">
                      {document.title}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#78847F]">
                      Current version {document.version}
                      {record
                        ? ` · Accepted ${formatDate(record.acceptedAt)}`
                        : " · Not accepted"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      current
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {current ? "Current" : record ? "Update needed" : "Missing"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#5C6964]">{document.body}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-bold">
                  <Link href={document.href} className="text-[#087E73]">
                    Read document
                  </Link>
                  <Link
                    href="/landlord/support?category=account"
                    className="text-[#78847F] hover:text-[#26332F]"
                  >
                    Ask a question
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </Panel>

      <p className="text-[11px] text-[#9AA5A0]">
        Acceptance records include the document version and timestamp. Contact
        support if a document looks wrong on your account.
      </p>
    </main>
  );
}

export default function LandlordTermsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1000px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-52 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 grid gap-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-xl bg-[#E5EAE7]"
              />
            ))}
          </div>
        </main>
      }
    >
      <TermsPage />
    </Suspense>
  );
}
