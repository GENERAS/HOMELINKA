import Link from "next/link";

import { SeekerSignOut } from "@/components/seeker-sign-out";
import { ensureSeeker, formatDate } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Badge, Card, PageHeader } from "../ui";

export const metadata = { title: "Security" };

export default async function RenterSecurityPage() {
  const phone = await getSeekerPhone();
  if (!phone) return null;
  const seeker = await ensureSeeker(phone);

  return (
    <>
      <PageHeader
        eyebrow="Account & support"
        title="Security centre"
        description="Review how your renter account is protected and close your session on this device."
        actions={
          <Link
            href="/renter/settings"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Back to settings
          </Link>
        }
      />
      <div className="grid gap-4 px-4 py-5 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-[#26332F]">
              This session
            </h2>
            <Badge tone="teal">Active</Badge>
          </div>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#78847F]">Signed in as</dt>
              <dd className="font-bold text-[#26332F]">{phone}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78847F]">Sign-in method</dt>
              <dd className="font-bold text-[#26332F]">Phone verification</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78847F]">Session length</dt>
              <dd className="font-bold text-[#26332F]">30 days</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78847F]">Account created</dt>
              <dd className="font-bold text-[#26332F]">
                {seeker?.createdAt ? formatDate(seeker.createdAt) : "—"}
              </dd>
            </div>
          </dl>
          <div className="mt-4 border-t border-[#F1F4F2] pt-3">
            <SeekerSignOut />
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-black text-[#26332F]">
            Account protection
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-5 text-[#5C6964]">
            <li>
              <span className="font-bold text-[#26332F]">
                Phone-based access.
              </span>{" "}
              Your session is tied to the Rwandan phone number you verified. Keep
              access to that SIM.
            </li>
            <li>
              <span className="font-bold text-[#26332F]">
                Contacts stay private.
              </span>{" "}
              Landlord phone numbers are only shown after a completed unlock or
              free credit.
            </li>
            <li>
              <span className="font-bold text-[#26332F]">
                Payments are verified.
              </span>{" "}
              Unlocks complete only after the payment provider confirms the
              transaction.
            </li>
            <li>
              <span className="font-bold text-[#26332F]">
                Shared device?
              </span>{" "}
              Sign out above. Sessions are per-browser; there is no remote
              sign-out list for phone sessions. Contact support if you lose your
              SIM.
            </li>
          </ul>
          <p className="mt-3 rounded-xl bg-[#F7F8F7] p-3 text-[11px] leading-5 text-[#78847F]">
            To change your phone number or report suspicious activity, use{" "}
            <Link
              href="/renter/reports"
              className="font-bold text-[#087E73]"
            >
              Reports &amp; Complaints
            </Link>{" "}
            or contact support.
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="text-sm font-black text-[#26332F]">
            What we never ask for
          </h2>
          <div className="mt-2 grid gap-2 text-xs text-[#5C6964] sm:grid-cols-3">
            <p className="rounded-xl bg-[#FDECE8] p-3">
              We never ask for your MoMo PIN or a payment to “hold” a room.
            </p>
            <p className="rounded-xl bg-[#FDECE8] p-3">
              We never ask you to share your one-time code with a landlord.
            </p>
            <p className="rounded-xl bg-[#FDECE8] p-3">
              We never hide the unlock price. Contact unlock costs are shown
              before payment.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
