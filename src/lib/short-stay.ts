import { RENT_BANDS } from "@/lib/listings";

export type AccommodationMode = "long_term" | "short_stay" | "both";
export type ShortStayBookingMode = "request" | "instant";
export type BrowsingMode = "long_term" | "short_stay";

export const MARKET_COOKIE = "inzu_market";

export function normalizeAccommodationMode(value: unknown): AccommodationMode {
  return value === "short_stay" || value === "both" ? value : "long_term";
}

export function isShortStayMode(mode: unknown): boolean {
  return mode === "short_stay" || mode === "both";
}

export function isLongTermMode(mode: unknown): boolean {
  return mode === "long_term" || mode === "both";
}

export function normalizeBrowsingMode(value: unknown): BrowsingMode {
  return value === "short_stay" ? "short_stay" : "long_term";
}

export function normalizeBookingMode(value: unknown): ShortStayBookingMode {
  return value === "instant" ? "instant" : "request";
}

export function shortStayLabel(mode: unknown): string {
  if (mode === "short_stay") return "Short stay";
  if (mode === "both") return "Long-term + short stay";
  return "Long-term rental";
}

export function browsingLabel(mode: BrowsingMode): string {
  return mode === "short_stay" ? "Short stays" : "Monthly rentals";
}

export function accommodationBadgeTone(
  mode: unknown,
): "brand" | "amber" | "indigo" {
  if (mode === "short_stay") return "amber";
  if (mode === "both") return "indigo";
  return "brand";
}

export const SHORT_STAY_RENT_BANDS = [
  { value: "under-20k", label: "Under 20k", min: 0, max: 20_000 },
  { value: "20k-50k", label: "20k–50k", min: 20_000, max: 50_000 },
  { value: "50k-100k", label: "50k–100k", min: 50_000, max: 100_000 },
  { value: "100k-plus", label: "100k+", min: 100_000, max: null },
] as const;

export const SHORT_STAY_AMENITIES = [
  { value: "wifi", label: "Fast Wi-Fi" },
  { value: "kitchen", label: "Equipped kitchen" },
  { value: "ac", label: "Air conditioning" },
  { value: "hot_water", label: "Hot water" },
  { value: "workspace", label: "Dedicated workspace" },
  { value: "tv", label: "TV" },
  { value: "washer", label: "Washing machine" },
  { value: "self_checkin", label: "Self check-in" },
  { value: "security", label: "24/7 security" },
  { value: "parking", label: "Parking" },
  { value: "garden", label: "Garden / terrace" },
  { value: "pool", label: "Pool" },
] as const;

export const SHORT_STAY_AMENITY_SET = new Set<string>(
  SHORT_STAY_AMENITIES.map((a) => a.value),
);

export function normalizeShortStayAmenities(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => SHORT_STAY_AMENITY_SET.has(item))
    .slice(0, SHORT_STAY_AMENITIES.length);
}

export function shortStayAmenityLabel(value: string): string {
  return (
    SHORT_STAY_AMENITIES.find((a) => a.value === value)?.label ??
    value.replaceAll("_", " ")
  );
}

export function bandsForMode(mode: BrowsingMode) {
  return mode === "short_stay" ? SHORT_STAY_RENT_BANDS : RENT_BANDS;
}

export function bandForMode(
  mode: BrowsingMode,
  value: string | undefined,
): (typeof RENT_BANDS)[number] | (typeof SHORT_STAY_RENT_BANDS)[number] | undefined {
  return bandsForMode(mode).find((band) => band.value === value);
}

export function displayPrice(
  listing: {
    rentRwf: number;
    nightlyRateRwf?: number | null;
    weeklyRateRwf?: number | null;
  },
  mode: BrowsingMode,
): { amount: number; unit: string; weekly?: number | null } {
  if (mode === "short_stay") {
    return {
      amount: listing.nightlyRateRwf ?? listing.rentRwf,
      unit: "night",
      weekly: listing.weeklyRateRwf ?? null,
    };
  }
  return { amount: listing.rentRwf, unit: "month" };
}
