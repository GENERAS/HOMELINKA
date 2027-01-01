export const LANDLORD_TERMS_VERSION = "2026-01";
export const LANDLORD_LISTING_RULES_VERSION = "2026-01";
export const LANDLORD_PRIVACY_VERSION = "2026-01";
export const AVAILABILITY_CONFIRMATION_DAYS = 14;
export const MIN_PROPERTY_PHOTOS = 5;
export const MAX_PROPERTY_PHOTOS = 20;
export const MAX_PROPERTY_DESCRIPTION = 2000;
export const MIN_PROPERTY_DESCRIPTION = 100;

export const LANDLORD_ACCOUNT_TYPES = [
  { value: "owner", label: "I own the property" },
  { value: "representative", label: "I represent the owner" },
  { value: "organization", label: "Property management organization" },
] as const;

export type LandlordAccountType =
  (typeof LANDLORD_ACCOUNT_TYPES)[number]["value"];

export const LANDLORD_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending: "Pending",
  available: "Published",
  under_review: "Pending",
  requires_correction: "Needs correction",
  approved: "Published",
  rejected: "Rejected",
  suspended: "Suspended",
  temporarily_unavailable: "Unavailable",
  confirmation_required: "Needs confirmation",
  rented: "Rented",
  expired: "Expired",
  archived: "Archived",
};

export const LANDLORD_STATUS_FILTERS = [
  { value: "available", label: "Published" },
  { value: "pending", label: "Pending" },
  { value: "requires_correction", label: "Needs correction" },
  { value: "confirmation_required", label: "Needs confirmation" },
  { value: "temporarily_unavailable", label: "Unavailable" },
  { value: "rented", label: "Rented" },
  { value: "expired", label: "Expired" },
  { value: "draft", label: "Draft" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "archived", label: "Archived" },
] as const;

export function landlordStatusLabel(status: string): string {
  return LANDLORD_STATUS_LABELS[status] ?? status.replaceAll("_", " ");
}

export function isPubliclyVisible(status: string): boolean {
  return status === "available" || status === "approved";
}

export function listingReference(id: string): string {
  return `HL-${id.replaceAll("-", "").slice(0, 6).toUpperCase()}`;
}

export function listingReferencePrefix(query: string): string | null {
  const match = query.trim().match(/^hl-?([0-9a-f]{3,})$/i);
  return match ? match[1].toLowerCase() : null;
}

export function listingCompleteness(input: {
  photoCount: number;
  publicDescription?: string | null;
  rentRwf?: number | null;
  neighborhood?: string | null;
  propertyType?: string | null;
  identityVerifiedAt?: Date | null;
  propertyVerifiedAt?: Date | null;
}): { score: number; missing: string[] } {
  const missing: string[] = [];
  let score = 0;

  const detailCount = [
    input.rentRwf,
    input.neighborhood,
    input.propertyType,
  ].filter(Boolean).length;
  score += Math.round((detailCount / 3) * 20);
  if (detailCount < 3) missing.push("core details");

  const photoScore = Math.min(1, input.photoCount / MIN_PROPERTY_PHOTOS);
  score += Math.round(photoScore * 30);
  if (input.photoCount < MIN_PROPERTY_PHOTOS) {
    missing.push(
      `${MIN_PROPERTY_PHOTOS - input.photoCount} more photo${
        MIN_PROPERTY_PHOTOS - input.photoCount === 1 ? "" : "s"
      }`,
    );
  }

  const descriptionLength = (input.publicDescription ?? "").trim().length;
  const descriptionScore = Math.min(
    1,
    descriptionLength / MIN_PROPERTY_DESCRIPTION,
  );
  score += Math.round(descriptionScore * 25);
  if (descriptionLength < MIN_PROPERTY_DESCRIPTION) {
    missing.push("a longer description");
  }

  if (input.identityVerifiedAt) score += 10;
  else missing.push("identity verification");

  if (input.propertyVerifiedAt) score += 15;
  else missing.push("property verification");

  return { score: Math.min(100, score), missing };
}

export const AVAILABILITY_ACTIONS = [
  { value: "confirm", label: "Confirm available" },
  { value: "rented", label: "Mark rented" },
  { value: "pause", label: "Pause listing" },
  { value: "resume", label: "Resume listing" },
  { value: "renew", label: "Renew listing" },
] as const;
