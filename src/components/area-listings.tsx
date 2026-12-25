import Link from "next/link";

import { AreaAlertForm, type AlertAreaCodes } from "./area-alert-form";
import { ListingCard, type ListingCardData } from "./listing-card";
import { PropertyGrid } from "./property-grid";
import { browsingLabel, type BrowsingMode } from "@/lib/short-stay";

export function AreaListings({
  items,
  total,
  areaLabel,
  feedHref,
  alertArea,
  mode = "long_term",
}: {
  items: ListingCardData[];
  total: number;
  areaLabel: string;
  feedHref: string;
  alertArea?: AlertAreaCodes;
  mode?: BrowsingMode;
}) {
  if (items.length === 0) {
    return (
      <div className="space-y-3">
        {alertArea && <AreaAlertForm area={alertArea} label={areaLabel} />}
        <div className="rounded-2xl border border-dashed border-border-strong p-10 text-center ">
          <p className="text-sm text-muted">
            No {browsingLabel(mode).toLowerCase()} in {areaLabel} yet. Check back soon, or{" "}
            <Link href="/list-property" className="font-semibold text-brand-600">
              list your property free
            </Link>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <PropertyGrid>
        {items.map((listing, index) => (
          <ListingCard
            key={listing.id}
            listing={listing}
            mode={mode}
            priority={index < 2}
          />
        ))}
      </PropertyGrid>
      {total > items.length && (
        <div className="mt-5 text-center">
          <Link
            href={mode === "short_stay" ? `${feedHref}${feedHref.includes("?") ? "&" : "?"}mode=short_stay` : feedHref}
            className="text-sm font-semibold text-brand-600 hover:underline"
          >
            See all {total} listings in {areaLabel}
          </Link>
        </div>
      )}
    </>
  );
}
