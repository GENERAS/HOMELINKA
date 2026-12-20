import Link from "next/link";

import { Card, PageHeader } from "../ui";

export const metadata = { title: "Reviewer guidelines" };

const CHECKLIST = [
  {
    title: "Location and access",
    body: "Confirm the district, sector, cell and neighborhood make sense together. Check the landmark and walking distance are realistic.",
  },
  {
    title: "Rent and charges",
    body: "Compare rent, deposit and advance with the description. Service and other charges must be understandable, not hidden in the text.",
  },
  {
    title: "Photos match the home",
    body: "Photos should show the actual property and the main rooms. Look out for stock photos, watermarks or pictures of a different home.",
  },
  {
    title: "Safety and privacy",
    body: "Flag unsafe structures, blocked exits, exposed personal details or photos that reveal people without consent.",
  },
  {
    title: "Duplicates",
    body: "Search the queue and reported listings for the same phone number, photos or address before approving a suspicious duplicate.",
  },
];

const DECISIONS = [
  {
    title: "Approve",
    body: "Use when the listing is accurate, complete and safe to publish. Add a short note if the landlord should know about a minor edit.",
    tone: "border-emerald-200 bg-emerald-50",
  },
  {
    title: "Request correction",
    body: "Use when the landlord can fix the problem: missing charges, unclear photos, wrong property type or an incomplete description.",
    tone: "border-amber-200 bg-amber-50",
  },
  {
    title: "Reject",
    body: "Use when the submission cannot be published as-is and correction is not enough, such as a fake property or repeated policy breach.",
    tone: "border-red-200 bg-red-50",
  },
  {
    title: "Suspend",
    body: "Use for live listings with a credible safety, fraud or accuracy problem. Suspension removes the listing from public view immediately.",
    tone: "border-red-200 bg-white",
  },
  {
    title: "Restore",
    body: "Use when the problem has been fixed or a report is not supported. Restoring publishes the listing again and alerts matching renters.",
    tone: "border-[#D9E2DD] bg-white",
  },
];

export default function ModeratorGuidelinesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Moderator handbook"
        title="Reviewer guidelines"
        description="A consistent review protects renters, keeps honest landlords visible and gives every decision a clear audit trail."
        actions={
          <Link
            href="/moderator/queue"
            className="inline-flex min-h-10 items-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
          >
            Go to queue
          </Link>
        }
      />

      <div className="grid gap-4 px-4 py-5 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Review checklist
            </h2>
            <div className="mt-3 space-y-3">
              {CHECKLIST.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#E5EAE7] bg-[#F7F8F7] p-3"
                >
                  <p className="text-xs font-bold text-[#26332F]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Decision guide
            </h2>
            <div className="mt-3 space-y-2">
              {DECISIONS.map((item) => (
                <div
                  key={item.title}
                  className={`rounded-xl border p-3 ${item.tone}`}
                >
                  <p className="text-xs font-bold text-[#26332F]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-[#5C6964]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Handling renter reports
            </h2>
            <ul className="mt-2 space-y-2 text-[11px] leading-5 text-[#5C6964]">
              <li>
                <span className="font-bold text-[#26332F]">Dismiss</span> when
                the listing record already answers the concern and no change is
                needed.
              </li>
              <li>
                <span className="font-bold text-[#26332F]">
                  Send for correction
                </span>{" "}
                when the landlord can fix the issue without a full suspension.
              </li>
              <li>
                <span className="font-bold text-[#26332F]">Suspend</span> when
                the report suggests fraud, an unsafe home or a serious
                mismatch.
              </li>
              <li className="rounded-lg bg-[#F7F8F7] px-3 py-2">
                Refund confirmation is handled by finance. Do not promise a
                refund on the phone or in a note.
              </li>
            </ul>
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Conduct and privacy
            </h2>
            <ul className="mt-2 space-y-2 text-[11px] leading-5 text-[#5C6964]">
              <li>Never ask a landlord for a commission or a private fee.</li>
              <li>Do not share renter phone numbers or reports outside the platform.</li>
              <li>Use the platform to contact landlords where possible.</li>
              <li>Record notes that you would be comfortable showing in an audit.</li>
            </ul>
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Escalate immediately
            </h2>
            <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
              Escalate to operations for threats, suspected criminal activity,
              identity theft, court orders or anything involving the safety of a
              renter. Suspend first if people could be harmed while the case is
              reviewed.
            </p>
          </Card>

          <Card>
            <h2 className="text-sm font-black text-[#26332F]">
              Service target
            </h2>
            <p className="mt-1 text-[11px] leading-5 text-[#78847F]">
              Aim to decide new listings within one working day. If you cannot
              finish a review, release it so the queue stays honest.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
