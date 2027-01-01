export const PROPERTY_CURRENCIES = [
  { value: "RWF", label: "Rwandan franc (RWF)" },
] as const;

export const PAYMENT_FREQUENCIES = [
  { value: "monthly", label: "Monthly" },
  { value: "weekly", label: "Weekly" },
  { value: "daily", label: "Daily" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
  { value: "one_off", label: "One-off" },
] as const;

export const ADVERTISER_RELATIONSHIPS = [
  { value: "owner", label: "I own the property" },
  { value: "authorized_representative", label: "Authorized representative" },
  { value: "property_manager", label: "Property manager" },
  { value: "agency", label: "Agency" },
  { value: "family_member", label: "Family member" },
] as const;

export const PROPERTY_SUBTYPES = [
  { value: "private_room", label: "Private room" },
  { value: "shared_room", label: "Shared room" },
  { value: "self_contained", label: "Self-contained" },
  { value: "annex", label: "Annex" },
  { value: "studio", label: "Studio" },
  { value: "apartment", label: "Apartment" },
  { value: "duplex", label: "Duplex" },
  { value: "bungalow", label: "Bungalow" },
  { value: "townhouse", label: "Townhouse" },
  { value: "entire_house", label: "Entire house" },
  { value: "serviced_apartment", label: "Serviced apartment" },
  { value: "hostel_bed", label: "Hostel bed" },
] as const;

const CURRENCY_VALUES = new Set<string>(PROPERTY_CURRENCIES.map((i) => i.value));
const FREQUENCY_VALUES = new Set<string>(PAYMENT_FREQUENCIES.map((i) => i.value));
const RELATIONSHIP_VALUES = new Set<string>(
  ADVERTISER_RELATIONSHIPS.map((i) => i.value),
);
const SUBTYPE_VALUES = new Set<string>(PROPERTY_SUBTYPES.map((i) => i.value));

function clean(value: unknown, max: number): string {
  return value == null ? "" : String(value).trim().slice(0, max);
}

export function normalizeCurrency(value: unknown): "RWF" {
  const candidate = clean(value, 10).toUpperCase();
  return CURRENCY_VALUES.has(candidate) ? (candidate as "RWF") : "RWF";
}

export function normalizePaymentFrequency(value: unknown): string {
  const candidate = clean(value, 30).toLowerCase();
  return FREQUENCY_VALUES.has(candidate) ? candidate : "monthly";
}

export function normalizeAdvertiserRelationship(value: unknown): string | null {
  const candidate = clean(value, 40).toLowerCase();
  return RELATIONSHIP_VALUES.has(candidate) ? candidate : null;
}

export function normalizePropertySubtype(value: unknown): string | null {
  const candidate = clean(value, 40).toLowerCase();
  return SUBTYPE_VALUES.has(candidate) ? candidate : null;
}

export function labelFor(
  options: readonly { value: string; label: string }[],
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  return options.find((item) => item.value === value)?.label ?? value;
}

export function optimizedCloudinaryUrl(
  secureUrl: string,
  options: { width?: number; quality?: "auto" | number } = {},
): string {
  const prefix = "https://res.cloudinary.com/";
  if (!secureUrl.startsWith(prefix)) return secureUrl;
  const uploadMarker = "/upload/";
  const markerIndex = secureUrl.indexOf(uploadMarker);
  if (markerIndex === -1) return secureUrl;
  const width = options.width && options.width > 0 ? Math.min(2400, Math.round(options.width)) : 800;
  const quality = options.quality ?? "auto";
  const transform = `f_auto,q_${quality},w_${width},c_limit`;
  const base = secureUrl.slice(0, markerIndex + uploadMarker.length);
  const rest = secureUrl.slice(markerIndex + uploadMarker.length);
  if (rest.startsWith(transform + "/")) return secureUrl;
  return `${base}${transform}/${rest.replace(/^f_auto,[^/]*\//, "")}`;
}

export function dedupeMedia<T extends { publicId: string; secureUrl: string }>(
  items: T[],
): T[] {
  const publicIds = new Set<string>();
  const urls = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const publicId = item.publicId.trim();
    const secureUrl = item.secureUrl.trim();
    if (!publicId || !secureUrl) continue;
    if (publicIds.has(publicId) || urls.has(secureUrl)) continue;
    publicIds.add(publicId);
    urls.add(secureUrl);
    result.push(item);
  }
  return result;
}
