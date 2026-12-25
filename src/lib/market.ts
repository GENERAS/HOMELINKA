import { cookies } from "next/headers";
import { ne, type SQL } from "drizzle-orm";

import { listings } from "@/db/schema";
import { MARKET_COOKIE, normalizeBrowsingMode, type BrowsingMode } from "@/lib/short-stay";

export { bandForMode, bandsForMode } from "@/lib/short-stay";
export type { BrowsingMode };

export async function getBrowsingMode(
  override?: string | string[] | null,
): Promise<BrowsingMode> {
  if (override != null) {
    return normalizeBrowsingMode(Array.isArray(override) ? override[0] : override);
  }
  const store = await cookies();
  return normalizeBrowsingMode(store.get(MARKET_COOKIE)?.value);
}

export function marketFilter(mode: BrowsingMode): SQL {
  return mode === "short_stay"
    ? ne(listings.accommodationMode, "long_term")
    : ne(listings.accommodationMode, "short_stay");
}

export function priceColumn(mode: BrowsingMode) {
  return mode === "short_stay" ? listings.nightlyRateRwf : listings.rentRwf;
}
