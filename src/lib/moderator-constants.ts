export const MODERATION_REASONS = [
  { value: "incomplete_details", label: "Incomplete listing details" },
  { value: "photos_missing", label: "Photos missing or unclear" },
  { value: "wrong_location", label: "Location does not match" },
  { value: "rent_mismatch", label: "Rent or charges unclear" },
  { value: "duplicate_listing", label: "Possible duplicate listing" },
  { value: "suspected_broker", label: "Suspected broker or fraud" },
  { value: "policy_violation", label: "Policy violation" },
  { value: "other", label: "Other" },
] as const;

export type ModerationReason =
  (typeof MODERATION_REASONS)[number]["value"];

export type ModerationChecklistItem = {
  id: string;
  label: string;
  group: "Landlord" | "Listing details" | "Photos & media" | "Risk & policy";
  hint?: string;
  mandatory: boolean;
};

export const MODERATION_CHECKLIST: readonly ModerationChecklistItem[] = [
  {
    id: "landlord_eligible",
    label: "Landlord account is eligible to publish",
    group: "Landlord",
    hint: "Account is active and not restricted from listing properties.",
    mandatory: true,
  },
  {
    id: "ownership_authorized",
    label: "Landlord is authorised to advertise the property",
    group: "Landlord",
    hint: "Owner, agent or manager has authority to rent the property.",
    mandatory: false,
  },
  {
    id: "title_clear",
    label: "Title is clear and describes the property",
    group: "Listing details",
    mandatory: true,
  },
  {
    id: "description_complete",
    label: "Description includes the important property details",
    group: "Listing details",
    mandatory: true,
  },
  {
    id: "rent_deposit_clear",
    label: "Rent, deposit, advance and extra charges are clear",
    group: "Listing details",
    mandatory: true,
  },
  {
    id: "location_accurate",
    label: "Province, district, sector and neighbourhood are accurate",
    group: "Listing details",
    mandatory: true,
  },
  {
    id: "property_type_accurate",
    label: "Property type, bedrooms and bathrooms match the listing",
    group: "Listing details",
    mandatory: true,
  },
  {
    id: "amenities_accurate",
    label: "Amenities and utilities match what is advertised",
    group: "Listing details",
    mandatory: false,
  },
  {
    id: "charges_transparent",
    label: "No hidden charges or misleading payment terms",
    group: "Listing details",
    mandatory: false,
  },
  {
    id: "availability_current",
    label: "Property is currently available",
    group: "Listing details",
    mandatory: true,
  },
  {
    id: "photos_minimum",
    label: "At least one suitable property photo is included",
    group: "Photos & media",
    mandatory: true,
  },
  {
    id: "photos_match_listing",
    label: "Photos match the property type and description",
    group: "Photos & media",
    mandatory: true,
  },
  {
    id: "no_sensitive_media",
    label: "No sensitive, unrelated or misleading media",
    group: "Photos & media",
    mandatory: false,
  },
  {
    id: "no_duplicate_listing",
    label: "No evidence this is a duplicate listing",
    group: "Risk & policy",
    mandatory: true,
  },
  {
    id: "no_broker_fee",
    label: "No broker commission or viewing fee is requested",
    group: "Risk & policy",
    mandatory: true,
  },
  {
    id: "no_scam_signals",
    label: "No fraud, impersonation or unsafe payment signals",
    group: "Risk & policy",
    mandatory: false,
  },
  {
    id: "no_policy_violation",
    label: "Listing complies with HomeLinka property policy",
    group: "Risk & policy",
    mandatory: true,
  },
  {
    id: "contact_details_safe",
    label: "No unsafe external contact details or off-platform pressure",
    group: "Risk & policy",
    mandatory: false,
  },
] as const;

export const MANDATORY_CHECKLIST_IDS = MODERATION_CHECKLIST.filter(
  (item) => item.mandatory,
).map((item) => item.id);

export const MODERATION_CHECKLIST_GROUPS = [
  "Landlord",
  "Listing details",
  "Photos & media",
  "Risk & policy",
] as const;
