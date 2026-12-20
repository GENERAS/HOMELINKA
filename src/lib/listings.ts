export const PROPERTY_TYPES = [
  { value: "single_room", label: "Single room" },
  { value: "self_contained", label: "Self-contained room" },
  { value: "annex", label: "Annex" },
  { value: "shared_room", label: "Shared room" },
  { value: "studio", label: "Studio apartment" },
  { value: "house_1br", label: "1-bedroom apartment" },
  { value: "house_2br", label: "2-bedroom apartment" },
  { value: "house_3br", label: "3-bedroom or larger" },
  { value: "entire_house", label: "Entire house" },
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number]["value"];

export const PROPERTY_TYPE_DESCRIPTIONS: Record<PropertyType, string> = {
  single_room: "Affordable private rooms",
  self_contained: "Private bathroom facilities",
  annex: "Independent small homes",
  shared_room: "Shared living options",
  studio: "Compact independent living",
  house_1br: "One-bedroom apartments",
  house_2br: "Two-bedroom apartments",
  house_3br: "Three bedrooms or more",
  entire_house: "Whole homes for families",
};

export const RENT_BANDS = [
  { value: "under-60k", label: "Under 60k", min: 0, max: 60_000 },
  { value: "60k-120k", label: "60k–120k", min: 60_000, max: 120_000 },
  { value: "120k-250k", label: "120k–250k", min: 120_000, max: 250_000 },
  { value: "250k-plus", label: "250k+", min: 250_000, max: null },
] as const;

export function rentBand(value: string | undefined) {
  return RENT_BANDS.find((b) => b.value === value);
}

export const AMENITIES = [
  { value: "water", label: "Water" },
  { value: "electricity", label: "Electricity" },
  { value: "private_bathroom", label: "Private bathroom" },
  { value: "private_toilet", label: "Private toilet" },
  { value: "kitchen", label: "Kitchen" },
  { value: "parking", label: "Parking" },
  { value: "fenced", label: "Fenced compound" },
  { value: "furnished", label: "Furnished" },
  { value: "tiled", label: "Tiled floor" },
] as const;

export type Amenity = (typeof AMENITIES)[number]["value"];

export const SORT_OPTIONS = [
  { value: "recommended", label: "Recommended" },
  { value: "nearest", label: "Nearest first" },
  { value: "price-asc", label: "Lowest price" },
  { value: "price-desc", label: "Highest price" },
  { value: "newest", label: "Recently added" },
  { value: "confirmed", label: "Recently confirmed" },
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number]["value"];

export const WATER_OPTIONS = ["inside", "shared tap"] as const;
export const ELECTRICITY_OPTIONS = ["separate cashpower", "shared meter"] as const;

export function propertyTypeLabel(value: string): string {
  return (
    PROPERTY_TYPES.find((t) => t.value === value)?.label ??
    value.replaceAll("_", " ")
  );
}

const AMENITY_LABELS: Record<string, string> = Object.fromEntries(
  AMENITIES.map((a) => [a.value, a.label]),
);

export function amenityLabel(value: string): string {
  return AMENITY_LABELS[value] ?? value.replaceAll("_", " ");
}
