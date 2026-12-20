import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LISTING_TTL_HOURS, UNLOCK_PRICE_RWF } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The rules for using HomeLinka as a renter or landlord.",
};

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <h1 className="text-2xl font-bold text-ink ">
          Terms of service
        </h1>
        <p className="mt-1 text-sm text-muted">
          Last updated: 6 December 2026
        </p>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-secondary ">
          <section>
            <h2 className="font-bold text-ink ">
              What HomeLinka does
            </h2>
            <p className="mt-1">
              HomeLinka is a marketplace that helps seekers find rooms and houses
              and contact landlords directly. We are not a party to the tenancy
              agreement and do not collect rent or deposits.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Unlock fee
            </h2>
            <p className="mt-1">
              Revealing a landlord contact costs {UNLOCK_PRICE_RWF} RWF unless you
              have a free credit. A successful unlock stays available under the
              same phone number in My Unlocks. Payment does not guarantee that a
              room is still vacant.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Landlord responsibilities
            </h2>
            <p className="mt-1">
              Landlords must post accurate information, have authority to rent the
              property, confirm vacancies, and avoid broker commissions or hidden
              charges. Listings last {LISTING_TTL_HOURS / 24} days unless the
              landlord reconfirms them. We may hide or remove listings that break
              these rules.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Reports and refunds
            </h2>
            <p className="mt-1">
              If a room was already taken or the listing was misleading, report it
              from the listing page. Confirmed cases may receive an unlock credit.
              Abuse of the report system can lead to restrictions.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Acceptable use
            </h2>
            <p className="mt-1">
              Do not scrape private data, misuse another person&apos;s phone
              number, post fraudulent listings, or use unlocked contacts for
              harassment or unauthorised marketing.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Availability and liability
            </h2>
            <p className="mt-1">
              The service is provided as available. We work to verify listings but
              cannot guarantee landlord behaviour, property condition, or
              uninterrupted service. Always inspect a property and agree terms
              before paying a deposit.
            </p>
          </section>
        </div>

        <p className="mt-5 text-sm">
          <Link
            href="/privacy"
            className="font-semibold text-brand-600 underline "
          >
            Read the privacy notice
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
