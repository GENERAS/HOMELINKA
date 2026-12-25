import { inArray } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";

import { db } from "@/db";
import { listings } from "@/db/schema";
import { PROPERTY_TYPES } from "@/lib/listings";
import { formatRwf, listingArea } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";
import { isShortStayMode, shortStayLabel } from "@/lib/short-stay";

import { Badge, EmptyState, PageHeader } from "../ui";

export const metadata = { title: "Compare properties" };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function amenityLabels(listing: {
  hasWater: boolean;
  hasElectricity: boolean;
  privateBathroom: boolean;
  privateToilet: boolean;
  hasKitchen: boolean;
  hasParking: boolean;
  fencedCompound: boolean;
  furnished: boolean;
  tiledFloor: boolean;
}) {
  return [
    listing.hasWater ? "Water" : null,
    listing.hasElectricity ? "Electricity" : null,
    listing.privateBathroom ? "Private bathroom" : null,
    listing.privateToilet ? "Private toilet" : null,
    listing.hasKitchen ? "Kitchen" : null,
    listing.hasParking ? "Parking" : null,
    listing.fencedCompound ? "Fenced compound" : null,
    listing.furnished ? "Furnished" : null,
    listing.tiledFloor ? "Tiled floor" : null,
  ].filter((label): label is string => Boolean(label));
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const [phone, params] = await Promise.all([getSeekerPhone(), searchParams]);
  if (!phone) return null;

  const ids = (params.ids ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => UUID_RE.test(id))
    .slice(0, 4);
  const uniqueIds = [...new Set(ids)];

  const rows =
    uniqueIds.length > 0
      ? await db.query.listings.findMany({
          where: inArray(listings.id, uniqueIds),
          columns: {
            landlordPhone: false,
            hiddenDirections: false,
          },
          with: {
            media: {
              orderBy: (table, { asc }) => [asc(table.sortOrder)],
              columns: { id: true, secureUrl: true },
              limit: 1,
            },
          },
        })
      : [];

  const ordered = uniqueIds
    .map((id) => rows.find((row) => row.id === id))
    .filter((row): row is (typeof rows)[number] => Boolean(row));

  const labels: { label: string; render: (row: (typeof rows)[number]) => string }[] = [
    {
      label: "Accommodation type",
      render: (row) => shortStayLabel(row.accommodationMode),
    },
    {
      label: "Monthly rent",
      render: (row) =>
        row.accommodationMode === "short_stay" && row.nightlyRateRwf != null
          ? `Not offered (${formatRwf(row.nightlyRateRwf)} / night)`
          : formatRwf(row.rentRwf),
    },
    {
      label: "Nightly rate",
      render: (row) =>
        isShortStayMode(row.accommodationMode) && row.nightlyRateRwf != null
          ? formatRwf(row.nightlyRateRwf)
          : "Not offered",
    },
    {
      label: "Weekly rate",
      render: (row) =>
        isShortStayMode(row.accommodationMode) && row.weeklyRateRwf != null
          ? formatRwf(row.weeklyRateRwf)
          : "Not offered",
    },
    {
      label: "Deposit",
      render: (row) =>
        `${row.depositMonths} month${row.depositMonths === 1 ? "" : "s"}`,
    },
    {
      label: "Advance payment",
      render: (row) =>
        `${row.advancePaymentMonths} month${row.advancePaymentMonths === 1 ? "" : "s"}`,
    },
    {
      label: "Type",
      render: (row) =>
        PROPERTY_TYPES.find((type) => type.value === row.propertyType)?.label ??
        row.propertyType.replaceAll("_", " "),
    },
    { label: "Bedrooms", render: (row) => String(row.bedrooms) },
    { label: "Bathrooms", render: (row) => String(row.bathrooms) },
    { label: "Area", render: (row) => listingArea(row) || "Not recorded" },
    {
      label: "Walk to road",
      render: (row) =>
        row.walkToRoadMins == null ? "Not recorded" : `${row.walkToRoadMins} min`,
    },
    {
      label: "Water",
      render: (row) => row.waterType?.replaceAll("_", " ") ?? "Not recorded",
    },
    {
      label: "Electricity",
      render: (row) =>
        row.electricityType?.replaceAll("_", " ") ?? "Not recorded",
    },
    {
      label: "Verification",
      render: (row) =>
        [
          row.landlordVerifiedAt ? "Phone" : null,
          row.identityVerifiedAt ? "ID" : null,
          row.propertyVerifiedAt ? "Property" : null,
        ]
          .filter(Boolean)
          .join(", ") || "Unverified",
    },
    {
      label: "Features",
      render: (row) => amenityLabels(row).join(", ") || "None listed",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Discover"
        title="Compare properties"
        description="Line up shortlisted homes on rent, space, verification and what is included."
        actions={
          <Link
            href="/renter/find"
            className="inline-flex min-h-10 items-center rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
          >
            Add more homes
          </Link>
        }
      />
      <div className="px-4 py-5 sm:px-6 lg:px-8">
        {ordered.length === 0 ? (
          <EmptyState
            title="Choose homes to compare"
            description="Open your saved properties and tick up to four homes, then press Compare selected."
            actionHref="/renter/saved"
            actionLabel="Go to saved properties"
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#E5EAE7] bg-white">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr>
                  <th className="w-36 border-b border-[#E5EAE7] bg-[#F9FAF9] p-3 text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
                    Property
                  </th>
                  {ordered.map((row) => (
                    <th
                      key={row.id}
                      className="min-w-52 border-b border-l border-[#E5EAE7] p-3 align-top"
                    >
                      <Link href={`/listings/${row.id}`} className="block">
                        <div className="relative h-28 overflow-hidden rounded-lg bg-[#F1F4F2]">
                          {row.media[0] ? (
                            <Image
                              src={row.media[0].secureUrl}
                              alt=""
                              fill
                              sizes="(max-width: 1024px) 50vw, 25vw"
                              className="object-cover"
                            />
                          ) : (
                            <div className="grid h-full place-items-center text-xs text-[#9AA5A0]">
                              No photo
                            </div>
                          )}
                        </div>
                        <p className="mt-2 line-clamp-2 font-black text-[#26332F]">
                          {row.title}
                        </p>
                      </Link>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Badge tone={row.status === "available" ? "teal" : "amber"}>
                          {row.status.replaceAll("_", " ")}
                        </Badge>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {labels.map((row) => (
                  <tr key={row.label} className="border-b border-[#F1F4F2] last:border-0">
                    <th className="bg-[#F9FAF9] p-3 text-left align-top text-xs font-bold uppercase tracking-wide text-[#9AA5A0]">
                      {row.label}
                    </th>
                    {ordered.map((listing) => (
                      <td
                        key={listing.id}
                        className="border-l border-[#F1F4F2] p-3 align-top font-medium text-[#26332F]"
                      >
                        {row.render(listing)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th className="bg-[#F9FAF9] p-3" />
                  {ordered.map((listing) => (
                    <td
                      key={listing.id}
                      className="border-l border-[#F1F4F2] p-3"
                    >
                      <Link
                        href={`/listings/${listing.id}`}
                        className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white hover:bg-[#066B62]"
                      >
                        View property
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
