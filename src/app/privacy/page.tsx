import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Privacy notice",
  description:
    "What data HomeLinka collects, why we collect it, and the choices renters and landlords have.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <h1 className="text-2xl font-bold text-ink ">
          Privacy notice
        </h1>
        <p className="mt-1 text-sm text-muted">
          Last updated: 6 December 2026
        </p>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-secondary ">
          <section>
            <h2 className="font-bold text-ink ">
              Data we collect
            </h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>Phone numbers used to verify seekers and unlock contacts.</li>
              <li>
                Landlord name, phone number, property details, photos and map
                location submitted with a listing.
              </li>
              <li>
                Unlock, payment status, reference, report and area-alert records.
              </li>
              <li>
                Search filters used to measure housing demand. Search analytics do
                not include your phone number.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Why we use it
            </h2>
            <p className="mt-1">
              To show listings, verify phone ownership, reveal landlord contacts
              after a successful unlock, process payments, restore purchases,
              prevent fraud, review reports, send area alerts, and measure demand.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              What stays private
            </h2>
            <p className="mt-1">
              Landlord phone numbers and hidden directions are not included in
              public listing data. They are shown only after a completed unlock to
              the verified seeker who paid, or in that seeker&apos;s My Unlocks
              page. Saved and recently viewed rooms are stored in your browser, not
              on our server.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Sharing
            </h2>
            <p className="mt-1">
              Payment providers receive the information needed to request and
              confirm a mobile-money payment. Hosting, database, image hosting and
              SMS providers process data on our behalf. We do not sell phone
              numbers or unlock history.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Retention
            </h2>
            <p className="mt-1">
              Unlock records are kept so you can restore contacts and so payment
              disputes can be reviewed. Expired or rejected listings may be kept
              for audit and safety purposes. Operational audit logs are retained
              for accountability.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Cookies and device storage
            </h2>
            <p className="mt-1">
              We use signed, secure cookies for renter sessions and staff access.
              Your browser may store your phone number, saved rooms and recently
              viewed rooms for convenience. You can clear them from your browser or
              the Saved page.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-ink ">
              Your choices
            </h2>
            <p className="mt-1">
              You can sign out of a renter session from Account, remove saved rooms
              from this device, and request correction of listing data through the
              help centre. Do not unlock a contact using a phone number you do not
              control.
            </p>
          </section>
        </div>

        <p className="mt-5 text-sm">
          <Link
            href="/help"
            className="font-semibold text-brand-600 underline "
          >
            Visit the help centre
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
