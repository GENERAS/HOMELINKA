import { db } from "@/db";
import { seekers } from "@/db/schema";

export const RENTER_LANGUAGES = ["rw", "en", "fr"] as const;
export const RENTER_CONTACT_METHODS = ["phone", "email", "whatsapp"] as const;

export type RentalPreferences = {
  locations?: string[];
  minRent?: number | null;
  maxRent?: number | null;
  propertyType?: string | null;
  bedrooms?: number | null;
  furnished?: boolean | null;
  moveDate?: string | null;
};

export type NotificationPreferences = {
  savedChanges: boolean;
  priceChanges: boolean;
  newListings: boolean;
  unlocks: boolean;
  payments: boolean;
  support: boolean;
  security: boolean;
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  savedChanges: true,
  priceChanges: true,
  newListings: true,
  unlocks: true,
  payments: true,
  support: true,
  security: true,
};

export const ACTIVITY_STAGES = [
  { value: "interested", label: "Interested" },
  { value: "contacted", label: "Contacted" },
  { value: "responded", label: "Response received" },
  { value: "viewing", label: "Viewing planned" },
  { value: "decision", label: "Decision" },
  { value: "closed", label: "Not pursuing" },
] as const;

export type ActivityStage = (typeof ACTIVITY_STAGES)[number]["value"];

const ACTIVITY_LABELS: Record<string, string> = Object.fromEntries(
  ACTIVITY_STAGES.map((stage) => [stage.value, stage.label]),
);

export const REPORT_CATEGORIES = [
  { value: "does_not_exist", label: "Property does not exist" },
  { value: "already_rented", label: "Property is already rented" },
  { value: "incorrect_price", label: "Incorrect price" },
  { value: "misleading_photos", label: "Misleading photographs" },
  { value: "false_information", label: "False property information" },
  { value: "suspicious_landlord", label: "Suspicious landlord" },
  { value: "incorrect_contact", label: "Incorrect contact information" },
  { value: "inappropriate", label: "Discrimination or conduct" },
  { value: "other", label: "Other issue" },
] as const;

const REPORT_LABELS: Record<string, string> = Object.fromEntries(
  REPORT_CATEGORIES.map((category) => [category.value, category.label]),
);

const REASON_FOR_CATEGORY: Record<
  string,
  "already_taken" | "broker_commission" | "inaccurate_info"
> = {
  does_not_exist: "inaccurate_info",
  already_rented: "already_taken",
  incorrect_price: "inaccurate_info",
  misleading_photos: "inaccurate_info",
  false_information: "inaccurate_info",
  suspicious_landlord: "broker_commission",
  incorrect_contact: "inaccurate_info",
  inappropriate: "broker_commission",
  other: "inaccurate_info",
};

export function reasonForCategory(category: string) {
  return REASON_FOR_CATEGORY[category] ?? "inaccurate_info";
}

export function reportCategoryLabel(value: string): string {
  return REPORT_LABELS[value] ?? value.replaceAll("_", " ");
}

export function reportStatusLabel(value: string): string {
  const labels: Record<string, string> = {
    submitted: "Submitted",
    under_review: "Under review",
    more_info_required: "More information required",
    resolved: "Resolved",
    closed: "Closed",
  };
  return labels[value] ?? value.replaceAll("_", " ");
}

export function activityStageLabel(value: string): string {
  return ACTIVITY_LABELS[value] ?? value.replaceAll("_", " ");
}

export function formatRwf(amount: number | null | undefined): string {
  if (amount == null) return "Rent not set";
  return `${amount.toLocaleString("en-US")} RWF`;
}

export function formatDate(
  value: Date | string | null | undefined,
  withTime = false,
): string {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(new Date(value));
}

export function formatRelative(value: Date | string | null | undefined): string {
  if (!value) return "Not recorded";
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const mins = Math.round(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 8) return `${days}d ago`;
  return formatDate(value);
}

export function maskPhone(phone: string): string {
  if (phone.length < 6) return phone;
  return `${phone.slice(0, 4)}•••${phone.slice(-3)}`;
}

export function renterFirstName(
  fullName: string | null | undefined,
  phone: string,
): string {
  const name = fullName?.trim();
  if (name) return name.split(/\s+/)[0];
  return `Renter ${phone.slice(-3)}`;
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function safeJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const value = JSON.parse(raw);
    return (value ?? fallback) as T;
  } catch {
    return fallback;
  }
}

export function notificationPreferences(
  raw: string | null,
): NotificationPreferences {
  return {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...safeJson<Partial<NotificationPreferences>>(raw, {}),
  };
}

export function listingArea(listing: {
  villageName?: string | null;
  cellName?: string | null;
  sectorName?: string | null;
  districtName?: string | null;
  neighborhood?: string | null;
}): string {
  return (
    [
      listing.villageName,
      listing.cellName,
      listing.sectorName,
      listing.districtName,
    ]
      .filter(Boolean)
      .join(", ") || listing.neighborhood || ""
  );
}

export async function ensureSeeker(phone: string) {
  await db.insert(seekers).values({ phoneNumber: phone }).onConflictDoNothing();
  return db.query.seekers.findFirst({
    where: (table, { eq }) => eq(table.phoneNumber, phone),
  });
}

type SearchFilterShape = Record<string, string | undefined>;

export function searchFiltersToQuery(filters: SearchFilterShape): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

export function describeSearchFilters(filters: SearchFilterShape): string {
  const parts: string[] = [];
  if (filters.q) parts.push(filters.q);
  if (filters.district) parts.push(`district ${filters.district}`);
  if (filters.sector) parts.push(`sector ${filters.sector}`);
  if (filters.type) parts.push(filters.type.replaceAll("_", " "));
  if (filters.min || filters.max) {
    parts.push(
      `${filters.min ? formatRwf(Number(filters.min)) : "Any"} – ${
        filters.max ? formatRwf(Number(filters.max)) : "Any"
      }`,
    );
  }
  if (filters.amenities) parts.push(filters.amenities.replaceAll(",", ", "));
  return parts.length > 0 ? parts.join(" · ") : "All available homes";
}
