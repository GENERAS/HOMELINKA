import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "pending",
  "available",
  "under_review",
  "requires_correction",
  "approved",
  "rejected",
  "suspended",
  "temporarily_unavailable",
  "confirmation_required",
  "rented",
  "expired",
  "archived",
]);

export const accommodationModeEnum = pgEnum("accommodation_mode", [
  "long_term",
  "short_stay",
  "both",
]);

export const shortStayBookingModeEnum = pgEnum("short_stay_booking_mode", [
  "request",
  "instant",
]);

export const shortStayBookingStatusEnum = pgEnum("short_stay_booking_status", [
  "pending_host_approval",
  "awaiting_payment",
  "payment_pending",
  "confirmed",
  "checked_in",
  "completed",
  "rejected",
  "expired",
  "cancelled",
  "refund_pending",
  "refunded",
  "disputed",
]);

export const shortStayPaymentStatusEnum = pgEnum("short_stay_payment_status", [
  "not_required",
  "pending",
  "paid",
  "failed",
  "refunded",
  "partially_refunded",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "mtn_momo",
  "airtel_money",
  "free_credit",
]);

export const unlockStatusEnum = pgEnum("unlock_status", [
  "pending",
  "completed",
  "failed",
]);

export const reportReasonEnum = pgEnum("report_reason", [
  "already_taken",
  "broker_commission",
  "inaccurate_info",
]);

export const reportAdminStatusEnum = pgEnum("report_admin_status", [
  "open",
  "confirmed_refunded",
  "dismissed",
]);

export const staffRoleEnum = pgEnum("staff_role", [
  "moderator",
  "verification",
  "support",
  "finance",
  "operations",
  "marketing",
  "content",
  "security",
  "district_admin",
  "province_admin",
  "national_admin",
  "admin",
  "superadmin",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    phoneNumber: text("phone_number").notNull(),
    email: text("email"),
    fullName: text("full_name"),
    preferredLanguage: text("preferred_language").default("rw"),
    contactPreference: text("contact_preference").default("phone"),
    profilePhotoUrl: text("profile_photo_url"),
    status: text("status").notNull().default("active"),
    adminNotes: text("admin_notes"),
    phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    suspendedAt: timestamp("suspended_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("users_phone_uq").on(table.phoneNumber),
    uniqueIndex("users_email_uq").on(table.email),
    index("users_status_idx").on(table.status),
  ],
);

export const userRoles = pgTable(
  "user_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("user_roles_user_role_uq").on(table.userId, table.role),
    index("user_roles_role_idx").on(table.role),
  ],
);

export const customRoles = pgTable(
  "custom_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    description: text("description"),
    baseRole: text("base_role").notNull().default("operations"),
    permissions: text("permissions").notNull().default("[]"),
    isActive: boolean("is_active").notNull().default(true),
    createdByStaffId: uuid("created_by_staff_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("custom_roles_name_uq").on(table.name),
    index("custom_roles_active_idx").on(table.isActive),
  ],
);

export const termsAcceptances = pgTable(
  "terms_acceptances",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    documentType: text("document_type").notNull(),
    documentVersion: text("document_version").notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    metadata: text("metadata"),
  },
  (table) => [
    index("terms_acceptances_user_idx").on(table.userId),
    uniqueIndex("terms_acceptances_user_doc_uq").on(
      table.userId,
      table.documentType,
      table.documentVersion,
    ),
  ],
);

export const landlordOrganizations = pgTable(
  "landlord_organizations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("landlord_orgs_owner_idx").on(table.ownerUserId),
    index("landlord_orgs_status_idx").on(table.status),
  ],
);

export const provinces = pgTable(
  "provinces",
  {
    code: integer("code").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug"),
  },
  (table) => [uniqueIndex("provinces_slug_uq").on(table.slug)],
);

export const districts = pgTable(
  "districts",
  {
    code: integer("code").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug"),
    provinceCode: integer("province_code")
      .notNull()
      .references(() => provinces.code, { onDelete: "cascade" }),
  },
  (table) => [
    index("districts_province_idx").on(table.provinceCode),
    uniqueIndex("districts_province_slug_uq").on(table.provinceCode, table.slug),
  ],
);

export const sectors = pgTable(
  "sectors",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug"),
    districtCode: integer("district_code")
      .notNull()
      .references(() => districts.code, { onDelete: "cascade" }),
  },
  (table) => [
    index("sectors_district_idx").on(table.districtCode),
    uniqueIndex("sectors_district_slug_uq").on(table.districtCode, table.slug),
  ],
);

export const cells = pgTable(
  "cells",
  {
    code: integer("code").primaryKey(),
    name: text("name").notNull(),
    sectorCode: text("sector_code")
      .notNull()
      .references(() => sectors.code, { onDelete: "cascade" }),
  },
  (table) => [index("cells_sector_idx").on(table.sectorCode)],
);

export const villages = pgTable(
  "villages",
  {
    code: integer("code").primaryKey(),
    name: text("name").notNull(),
    cellCode: integer("cell_code")
      .notNull()
      .references(() => cells.code, { onDelete: "cascade" }),
  },
  (table) => [index("villages_cell_idx").on(table.cellCode)],
);

export const locationCorrections = pgTable(
  "location_corrections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    locationLevel: text("location_level").notNull(),
    locationCode: text("location_code").notNull(),
    currentName: text("current_name"),
    proposedName: text("proposed_name").notNull(),
    note: text("note").notNull(),
    status: text("status").notNull().default("pending"),
    requestedBy: text("requested_by"),
    reviewedByStaffId: uuid("reviewed_by_staff_id"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("location_corrections_status_idx").on(table.status),
    index("location_corrections_location_idx").on(
      table.locationLevel,
      table.locationCode,
    ),
  ],
);

export const listings = pgTable("listings", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  neighborhood: text("neighborhood").notNull(),
  provinceCode: integer("province_code"),
  provinceName: text("province_name"),
  districtCode: integer("district_code"),
  districtName: text("district_name"),
  sectorCode: text("sector_code"),
  sectorName: text("sector_name"),
  cellCode: integer("cell_code"),
  cellName: text("cell_name"),
  villageCode: integer("village_code"),
  villageName: text("village_name"),
  propertyType: text("property_type").notNull(),
  propertySubtype: text("property_subtype"),
  currency: text("currency").notNull().default("RWF"),
  paymentFrequency: text("payment_frequency").notNull().default("monthly"),
  rooms: integer("rooms"),
  advertiserRelationship: text("advertiser_relationship"),
  authorizationEvidenceRef: text("authorization_evidence_ref"),
  rentRwf: integer("rent_rwf").notNull(),
  depositMonths: integer("deposit_months").notNull().default(1),
  waterType: text("water_type"),
  electricityType: text("electricity_type"),
  walkToRoadMins: integer("walk_to_road_mins"),
  commonArea: text("common_area"),
  landmark: text("landmark"),
  popularArea: text("popular_area"),
  houseRules: text("house_rules"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  publicDescription: text("public_description"),
  bedrooms: integer("bedrooms"),
  bathrooms: integer("bathrooms"),
  toilets: integer("toilets"),
  propertyCondition: text("property_condition"),
  securityFeatures: text("security_features"),
  accessibility: text("accessibility"),
  hasInternet: boolean("has_internet").notNull().default(false),
  serviceChargeRwf: integer("service_charge_rwf"),
  chargesDescription: text("charges_description"),
  advancePaymentMonths: integer("advance_payment_months").notNull().default(0),
  utilityCostRwf: integer("utility_cost_rwf"),
  otherChargesRwf: integer("other_charges_rwf"),
  furnished: boolean("furnished").notNull().default(false),
  isShared: boolean("is_shared").notNull().default(false),
  hasWater: boolean("has_water").notNull().default(false),
  hasElectricity: boolean("has_electricity").notNull().default(false),
  privateBathroom: boolean("private_bathroom").notNull().default(false),
  privateToilet: boolean("private_toilet").notNull().default(false),
  hasKitchen: boolean("has_kitchen").notNull().default(false),
  hasParking: boolean("has_parking").notNull().default(false),
  fencedCompound: boolean("fenced_compound").notNull().default(false),
  tiledFloor: boolean("tiled_floor").notNull().default(false),
  hiddenDirections: text("hidden_directions"),
  landlordName: text("landlord_name").notNull(),
  landlordPhone: text("landlord_phone").notNull(),
  landlordUserId: uuid("landlord_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  organizationId: uuid("organization_id").references(
    () => landlordOrganizations.id,
    { onDelete: "set null" },
  ),
  landlordVerifiedAt: timestamp("landlord_verified_at", {
    withTimezone: true,
  }),
  identityVerifiedAt: timestamp("identity_verified_at", {
    withTimezone: true,
  }),
  propertyVerifiedAt: timestamp("property_verified_at", {
    withTimezone: true,
  }),
  flagged: boolean("flagged").notNull().default(false),
  flagReason: text("flag_reason"),
  moderationNote: text("moderation_note"),
  manageToken: uuid("manage_token").notNull().defaultRandom(),
  isFeatured: boolean("is_featured").notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  status: listingStatusEnum("status").notNull().default("pending"),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
  vacancyReminderAt: timestamp("vacancy_reminder_at", {
    withTimezone: true,
  }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  rentedAt: timestamp("rented_at", { withTimezone: true }),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  accommodationMode: accommodationModeEnum("accommodation_mode")
    .notNull()
    .default("long_term"),
  nightlyRateRwf: integer("nightly_rate_rwf"),
  weeklyRateRwf: integer("weekly_rate_rwf"),
  cleaningFeeRwf: integer("cleaning_fee_rwf"),
  maxGuests: integer("max_guests"),
  beds: integer("beds"),
  checkInTime: text("check_in_time"),
  checkOutTime: text("check_out_time"),
  minStayNights: integer("min_stay_nights").default(1),
  shortStayBookingMode: shortStayBookingModeEnum("short_stay_booking_mode")
    .default("request"),
  shortStayCancellationPolicy: text("short_stay_cancellation_policy"),
  shortStayAmenities: jsonb("short_stay_amenities")
    .$type<string[]>()
    .notNull()
    .default([]),
  shortStayEnabled: boolean("short_stay_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
},
  (table) => [
    index("listings_hierarchy_idx").on(
      table.provinceCode,
      table.districtCode,
      table.sectorCode,
      table.cellCode,
      table.villageCode,
    ),
    index("listings_status_created_idx").on(
      table.status,
      table.isFeatured,
      table.createdAt,
    ),
    index("listings_rent_idx").on(table.rentRwf),
    index("listings_nightly_idx").on(table.status, table.nightlyRateRwf),
    index("listings_public_search_idx").on(
      table.status,
      table.accommodationMode,
      table.provinceCode,
      table.districtCode,
    ),
    index("listings_geo_search_idx").on(
      table.status,
      table.latitude,
      table.longitude,
    ),
    index("listings_featured_verified_idx").on(
      table.status,
      table.isFeatured,
      table.lastVerifiedAt,
    ),
    index("listings_mode_idx").on(table.accommodationMode, table.status),
    index("listings_landlord_phone_idx").on(table.landlordPhone),
    index("listings_landlord_user_idx").on(table.landlordUserId),
    index("listings_organization_idx").on(table.organizationId),
    uniqueIndex("listings_manage_token_uq").on(table.manageToken),
  ],
);

export const listingMedia = pgTable(
  "listing_media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    cloudinaryPublicId: text("cloudinary_public_id").notNull(),
    secureUrl: text("secure_url").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("listing_media_listing_idx").on(table.listingId)],
);

export const listingDrafts = pgTable(
  "listing_drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id").references(
      () => landlordOrganizations.id,
      { onDelete: "cascade" },
    ),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    step: integer("step").notNull().default(1),
    data: text("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("listing_drafts_user_idx").on(table.userId),
    index("listing_drafts_org_idx").on(table.organizationId),
  ],
);

export const availabilityEvents = pgTable(
  "availability_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    event: text("event").notNull(),
    previousStatus: text("previous_status"),
    newStatus: text("new_status"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("availability_events_listing_idx").on(table.listingId)],
);

export const landlordMemberships = pgTable(
  "landlord_memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => landlordOrganizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("representative"),
    status: text("status").notNull().default("invited"),
    phoneNumber: text("phone_number").notNull(),
    email: text("email"),
    inviteTokenHash: text("invite_token_hash"),
    inviteExpiresAt: timestamp("invite_expires_at", { withTimezone: true }),
    assignmentPlan: text("assignment_plan"),
    invitedByUserId: uuid("invited_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    invitedAt: timestamp("invited_at", { withTimezone: true }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("landlord_memberships_invite_uq").on(table.inviteTokenHash),
    uniqueIndex("landlord_memberships_org_user_uq").on(
      table.organizationId,
      table.userId,
    ),
    index("landlord_memberships_org_idx").on(table.organizationId),
    index("landlord_memberships_user_idx").on(table.userId),
    index("landlord_memberships_phone_idx").on(table.phoneNumber),
  ],
);

export const representativeAssignments = pgTable(
  "representative_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => landlordMemberships.id, { onDelete: "cascade" }),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    permissions: text("permissions").notNull().default("[]"),
    status: text("status").notNull().default("active"),
    assignedByUserId: uuid("assigned_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("representative_assignments_uq").on(
      table.membershipId,
      table.listingId,
    ),
    index("representative_assignments_listing_idx").on(table.listingId),
    index("representative_assignments_status_idx").on(table.status),
  ],
);

export const seekers = pgTable("seekers", {
  phoneNumber: text("phone_number").primaryKey(),
  freeUnlockCredits: integer("free_unlock_credits").notNull().default(0),
  isBlocked: boolean("is_blocked").notNull().default(false),
  fullName: text("full_name"),
  email: text("email"),
  profilePhotoUrl: text("profile_photo_url"),
  preferredLanguage: text("preferred_language").notNull().default("rw"),
  contactPreference: text("contact_preference").notNull().default("phone"),
  rentalPreferences: text("rental_preferences"),
  notificationPreferences: text("notification_preferences"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const unlocks = pgTable("unlocks", {
  id: uuid("id").primaryKey().defaultRandom(),
  seekerPhone: text("seeker_phone").notNull(),
  listingId: uuid("listing_id")
    .notNull()
    .references(() => listings.id, { onDelete: "cascade" }),
  amountRwf: integer("amount_rwf").notNull().default(0),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  gatewayReference: text("gateway_reference"),
  transactionId: uuid("transaction_id"),
  productKey: text("product_key"),
  status: unlockStatusEnum("status").notNull().default("pending"),
  failureReason: text("failure_reason"),
  providerStatus: text("provider_status"),
  reconciledAt: timestamp("reconciled_at", { withTimezone: true }),
  reconciledByStaffId: uuid("reconciled_by_staff_id"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  },
  (table) => [
    index("unlocks_seeker_idx").on(table.seekerPhone),
    index("unlocks_listing_status_idx").on(table.listingId, table.status),
    uniqueIndex("unlocks_gateway_reference_uq").on(table.gatewayReference),
  ],
);

export const savedCollections = pgTable(
  "saved_collections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seekerPhone: text("seeker_phone").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("saved_collections_phone_name_uq").on(
      table.seekerPhone,
      table.name,
    ),
    index("saved_collections_phone_idx").on(table.seekerPhone),
  ],
);

export const savedProperties = pgTable(
  "saved_properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seekerPhone: text("seeker_phone").notNull(),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    collectionId: uuid("collection_id").references(() => savedCollections.id, {
      onDelete: "set null",
    }),
    note: text("note"),
    titleSnapshot: text("title_snapshot").notNull(),
    rentSnapshot: integer("rent_snapshot"),
    areaSnapshot: text("area_snapshot"),
    imageSnapshot: text("image_snapshot"),
    statusSnapshot: text("status_snapshot"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("saved_properties_phone_listing_uq").on(
      table.seekerPhone,
      table.listingId,
    ),
    index("saved_properties_phone_idx").on(table.seekerPhone),
    index("saved_properties_collection_idx").on(table.collectionId),
  ],
);

export const renterListingViews = pgTable(
  "renter_listing_views",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seekerPhone: text("seeker_phone").notNull(),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    titleSnapshot: text("title_snapshot").notNull(),
    rentSnapshot: integer("rent_snapshot"),
    areaSnapshot: text("area_snapshot"),
    imageSnapshot: text("image_snapshot"),
    viewCount: integer("view_count").notNull().default(1),
    viewedAt: timestamp("viewed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("renter_listing_views_phone_listing_uq").on(
      table.seekerPhone,
      table.listingId,
    ),
    index("renter_listing_views_phone_idx").on(
      table.seekerPhone,
      table.viewedAt,
    ),
  ],
);

export const renterActivities = pgTable(
  "renter_activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seekerPhone: text("seeker_phone").notNull(),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    titleSnapshot: text("title_snapshot").notNull(),
    stage: text("stage").notNull().default("interested"),
    note: text("note"),
    viewingAt: timestamp("viewing_at", { withTimezone: true }),
    reminderAt: timestamp("reminder_at", { withTimezone: true }),
    decision: text("decision"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("renter_activities_phone_listing_uq").on(
      table.seekerPhone,
      table.listingId,
    ),
    index("renter_activities_phone_idx").on(
      table.seekerPhone,
      table.updatedAt,
    ),
  ],
);

export const renterActivityEvents = pgTable(
  "renter_activity_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    activityId: uuid("activity_id")
      .notNull()
      .references(() => renterActivities.id, { onDelete: "cascade" }),
    stage: text("stage").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("renter_activity_events_activity_idx").on(table.activityId),
  ],
);

export const savedSearches = pgTable(
  "saved_searches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seekerPhone: text("seeker_phone").notNull(),
    name: text("name").notNull(),
    filters: text("filters").notNull(),
    alertsEnabled: boolean("alerts_enabled").notNull().default(false),
    frequency: text("frequency").notNull().default("daily"),
    lastNotifiedAt: timestamp("last_notified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("saved_searches_phone_idx").on(table.seekerPhone, table.createdAt),
  ],
);

export const accountRequests = pgTable(
  "account_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seekerPhone: text("seeker_phone").notNull(),
    type: text("type").notNull(),
    details: text("details"),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("account_requests_phone_idx").on(table.seekerPhone)],
);

export const refundRequests = pgTable(
  "refund_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    unlockId: uuid("unlock_id").references(() => unlocks.id, {
      onDelete: "set null",
    }),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    requesterPhone: text("requester_phone").notNull(),
    amountRwf: integer("amount_rwf").notNull().default(0),
    reason: text("reason").notNull(),
    status: text("status").notNull().default("pending"),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    reviewedByStaffId: uuid("reviewed_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    decisionReason: text("decision_reason"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    refundedAt: timestamp("refunded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("refund_requests_status_idx").on(table.status),
    index("refund_requests_phone_idx").on(table.requesterPhone),
    index("refund_requests_listing_idx").on(table.listingId),
  ],
);

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  listingId: uuid("listing_id")
    .notNull()
    .references(() => listings.id, { onDelete: "cascade" }),
  seekerPhone: text("seeker_phone").notNull(),
  reason: reportReasonEnum("reason").notNull(),
  adminStatus: reportAdminStatusEnum("admin_status").notNull().default("open"),
  category: text("category").notNull().default("other"),
  details: text("details"),
  evidence: text("evidence"),
  seekerStatus: text("seeker_status").notNull().default("submitted"),
  resolutionNote: text("resolution_note"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
},
  (table) => [
    index("reports_admin_status_idx").on(table.adminStatus),
    index("reports_seeker_idx").on(table.seekerPhone, table.createdAt),
  ],
);

export const blockedPhones = pgTable("blocked_phones", {
  phoneNumber: text("phone_number").primaryKey(),
  reason: text("reason"),
  blockedAt: timestamp("blocked_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const areaAlerts = pgTable(
  "area_alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    phoneNumber: text("phone_number").notNull(),
    provinceCode: integer("province_code").notNull(),
    districtCode: integer("district_code").notNull(),
    sectorCode: text("sector_code"),
    cellCode: integer("cell_code"),
    villageCode: integer("village_code"),
    isActive: boolean("is_active").notNull().default(true),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("area_alerts_phone_idx").on(table.phoneNumber),
    index("area_alerts_sector_idx").on(table.sectorCode),
    index("area_alerts_village_idx").on(table.villageCode),
  ],
);

export const searchEvents = pgTable(
  "search_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    query: text("query"),
    provinceCode: integer("province_code"),
    districtCode: integer("district_code"),
    sectorCode: text("sector_code"),
    cellCode: integer("cell_code"),
    villageCode: integer("village_code"),
    propertyType: text("property_type"),
    minRentRwf: integer("min_rent_rwf"),
    maxRentRwf: integer("max_rent_rwf"),
    resultCount: integer("result_count").notNull().default(0),
    seekerPhone: text("seeker_phone"),
    filters: text("filters"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("search_events_created_idx").on(table.createdAt),
    index("search_events_district_idx").on(table.districtCode),
    index("search_events_sector_idx").on(table.sectorCode),
    index("search_events_renter_idx").on(table.seekerPhone, table.createdAt),
  ],
);

export const staff = pgTable(
  "staff",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    identifier: text("identifier").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: staffRoleEnum("role").notNull().default("moderator"),
    email: text("email"),
    phone: text("phone"),
    department: text("department"),
    adminLevel: text("admin_level").notNull().default("national"),
    permissions: text("permissions").notNull().default("role"),
    customRoleId: uuid("custom_role_id").references(() => customRoles.id, {
      onDelete: "set null",
    }),
    supervisorStaffId: uuid("supervisor_staff_id"),
    isActive: boolean("is_active").notNull().default(true),
    invitationStatus: text("invitation_status").notNull().default("active"),
    inviteTokenHash: text("invite_token_hash"),
    inviteExpiresAt: timestamp("invite_expires_at", { withTimezone: true }),
    invitedBy: text("invited_by"),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    sessionVersion: integer("session_version").notNull().default(1),
    mfaRequired: boolean("mfa_required").notNull().default(false),
    mfaEnabled: boolean("mfa_enabled").notNull().default(false),
    mfaSecret: text("mfa_secret"),
    accessExpiresAt: timestamp("access_expires_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("staff_identifier_uq").on(table.identifier),
    uniqueIndex("staff_email_uq").on(table.email),
    uniqueIndex("staff_phone_uq").on(table.phone),
    uniqueIndex("staff_invite_token_uq").on(table.inviteTokenHash),
    index("staff_department_idx").on(table.department),
    index("staff_status_idx").on(table.isActive),
  ],
);

export const staffGeographicScopes = pgTable(
  "staff_geographic_scopes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    level: text("level").notNull(),
    provinceCode: integer("province_code").references(() => provinces.code, {
      onDelete: "cascade",
    }),
    districtCode: integer("district_code").references(() => districts.code, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("staff_scopes_staff_idx").on(table.staffId),
    uniqueIndex("staff_scopes_uq").on(
      table.staffId,
      table.level,
      table.provinceCode,
      table.districtCode,
    ),
  ],
);

export const supportTickets = pgTable(
  "support_tickets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ticketNumber: text("ticket_number").notNull(),
    requesterPhone: text("requester_phone").notNull(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    category: text("category").notNull().default("general"),
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    status: text("status").notNull().default("open"),
    priority: text("priority").notNull().default("normal"),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    slaDueAt: timestamp("sla_due_at", { withTimezone: true }),
    resolution: text("resolution"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("support_tickets_number_uq").on(table.ticketNumber),
    index("support_tickets_phone_idx").on(table.requesterPhone),
    index("support_tickets_status_idx").on(table.status),
    index("support_tickets_assigned_idx").on(table.assignedStaffId),
  ],
);

export const supportMessages = pgTable(
  "support_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => supportTickets.id, { onDelete: "cascade" }),
    authorType: text("author_type").notNull(),
    authorId: text("author_id"),
    body: text("body").notNull(),
    isInternal: boolean("is_internal").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("support_messages_ticket_idx").on(table.ticketId)],
);

export const verificationCases = pgTable(
  "verification_cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "cascade",
    }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    subjectType: text("subject_type").notNull(),
    status: text("status").notNull().default("submitted"),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    evidenceSummary: text("evidence_summary"),
    decisionReason: text("decision_reason"),
    decidedByStaffId: uuid("decided_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("verification_cases_status_idx").on(table.status),
    index("verification_cases_listing_idx").on(table.listingId),
    index("verification_cases_assigned_idx").on(table.assignedStaffId),
  ],
);

export const moderationCases = pgTable(
  "moderation_cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending"),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    reason: text("reason"),
    notes: text("notes"),
    previousStatus: text("previous_status"),
    newStatus: text("new_status"),
    decidedByStaffId: uuid("decided_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("moderation_cases_status_idx").on(table.status),
    index("moderation_cases_listing_idx").on(table.listingId),
  ],
);

export const approvalRequests = pgTable(
  "approval_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestType: text("request_type").notNull(),
    requestedByStaffId: uuid("requested_by_staff_id").references(
      () => staff.id,
      { onDelete: "set null" },
    ),
    status: text("status").notNull().default("pending"),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    payload: text("payload"),
    reason: text("reason").notNull(),
    decidedByStaffId: uuid("decided_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    decisionReason: text("decision_reason"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("approval_requests_status_idx").on(table.status),
    index("approval_requests_requester_idx").on(table.requestedByStaffId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    phoneNumber: text("phone_number"),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("notifications_user_idx").on(table.userId),
    index("notifications_phone_idx").on(table.phoneNumber),
    index("notifications_phone_read_idx").on(
      table.phoneNumber,
      table.readAt,
    ),
  ],
);

export const platformSettings = pgTable(
  "platform_settings",
  {
    key: text("key").primaryKey(),
    value: text("value").notNull(),
    description: text("description"),
    category: text("category").notNull().default("general"),
    updatedByStaffId: uuid("updated_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

export const featureFlags = pgTable(
  "feature_flags",
  {
    key: text("key").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    enabled: boolean("enabled").notNull().default(false),
    rolloutPct: integer("rollout_pct").notNull().default(100),
    updatedByStaffId: uuid("updated_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    audience: text("audience").notNull().default("all"),
    channel: text("channel").notNull().default("in_app"),
    status: text("status").notNull().default("draft"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdByStaffId: uuid("created_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("announcements_status_idx").on(table.status)],
);

export const notificationTemplates = pgTable(
  "notification_templates",
  {
    key: text("key").primaryKey(),
    name: text("name").notNull(),
    channel: text("channel").notNull().default("in_app"),
    subject: text("subject"),
    body: text("body").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    updatedByStaffId: uuid("updated_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

export const systemIncidents = pgTable(
  "system_incidents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    severity: text("severity").notNull().default("minor"),
    status: text("status").notNull().default("open"),
    affectedArea: text("affected_area"),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    createdByStaffId: uuid("created_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("system_incidents_status_idx").on(table.status),
    index("system_incidents_severity_idx").on(table.severity),
  ],
);

export const investigationCases = pgTable(
  "investigation_cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseNumber: text("case_number").notNull(),
    subjectType: text("subject_type").notNull(),
    subjectId: text("subject_id"),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    category: text("category").notNull().default("fraud"),
    priority: text("priority").notNull().default("normal"),
    status: text("status").notNull().default("open"),
    summary: text("summary").notNull(),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    resolution: text("resolution"),
    createdByStaffId: uuid("created_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("investigation_cases_number_uq").on(table.caseNumber),
    index("investigation_cases_status_idx").on(table.status),
    index("investigation_cases_listing_idx").on(table.listingId),
  ],
);

export const emailOtps = pgTable(
  "email_otps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    purpose: text("purpose").notNull().default("verify"),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("email_otps_email_idx").on(table.email, table.createdAt)],
);

export const phoneOtps = pgTable(
  "phone_otps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    phoneNumber: text("phone_number").notNull(),
    purpose: text("purpose").notNull().default("verify"),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("phone_otps_phone_idx").on(table.phoneNumber, table.createdAt),
  ],
);

export const pricingProducts = pgTable(
  "pricing_products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    category: text("category").notNull(),
    kind: text("kind").notNull().default("one_time"),
    billingInterval: text("billing_interval"),
    currency: text("currency").notNull().default("RWF"),
    unitAmountMinor: integer("unit_amount_minor").notNull().default(0),
    isQuoteBased: boolean("is_quote_based").notNull().default(false),
    startingAt: boolean("starting_at").notNull().default(false),
    activeListingLimit: integer("active_listing_limit"),
    includedUnits: integer("included_units"),
    creditAmount: integer("credit_amount"),
    durationDays: integer("duration_days"),
    deliverables: text("deliverables").notNull().default("[]"),
    exclusions: text("exclusions").notNull().default("[]"),
    entitlements: text("entitlements").notNull().default("{}"),
    active: boolean("active").notNull().default(true),
    displayOrder: integer("display_order").notNull().default(100),
    metadata: text("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("pricing_products_key_uq").on(table.key),
    index("pricing_products_category_idx").on(table.category, table.active),
  ],
);

export const pricingProductPrices = pgTable(
  "pricing_product_prices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id").notNull().references(() => pricingProducts.id, { onDelete: "cascade" }),
    currency: text("currency").notNull().default("RWF"),
    unitAmountMinor: integer("unit_amount_minor").notNull().default(0),
    effectiveFrom: timestamp("effective_from", { withTimezone: true }).notNull().defaultNow(),
    effectiveTo: timestamp("effective_to", { withTimezone: true }),
    createdByStaffId: uuid("created_by_staff_id").references(() => staff.id, { onDelete: "set null" }),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("pricing_product_prices_product_idx").on(table.productId, table.effectiveFrom),
  ],
);

export const billingTransactions = pgTable(
  "billing_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull(),
    providerReference: text("provider_reference"),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    organizationId: uuid("organization_id").references(() => landlordOrganizations.id, { onDelete: "set null" }),
    seekerPhone: text("seeker_phone"),
    productKey: text("product_key"),
    purpose: text("purpose").notNull(),
    status: text("status").notNull().default("pending"),
    amountRwf: integer("amount_rwf").notNull().default(0),
    currency: text("currency").notNull().default("RWF"),
    paymentMethod: text("payment_method"),
    providerStatus: text("provider_status"),
    failureReason: text("failure_reason"),
    idempotencyKey: text("idempotency_key"),
    metadata: text("metadata"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("billing_transactions_reference_uq").on(table.reference),
    uniqueIndex("billing_transactions_idempotency_uq").on(table.idempotencyKey),
    index("billing_transactions_status_idx").on(table.status, table.createdAt),
    index("billing_transactions_org_idx").on(table.organizationId),
    index("billing_transactions_phone_idx").on(table.seekerPhone),
  ],
);

export const landlordSubscriptions = pgTable(
  "landlord_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id").notNull().references(() => landlordOrganizations.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => pricingProducts.id, { onDelete: "set null" }),
    productKey: text("product_key").notNull(),
    status: text("status").notNull().default("pending"),
    billingInterval: text("billing_interval").notNull().default("monthly"),
    currentPeriodStart: timestamp("current_period_start", { withTimezone: true }),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    lastTransactionId: uuid("last_transaction_id").references(() => billingTransactions.id, { onDelete: "set null" }),
    metadata: text("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("landlord_subscriptions_org_idx").on(table.organizationId, table.status),
    index("landlord_subscriptions_period_end_idx").on(table.currentPeriodEnd),
  ],
);

export const landlordSubscriptionEvents = pgTable(
  "landlord_subscription_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subscriptionId: uuid("subscription_id").notNull().references(() => landlordSubscriptions.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    previousStatus: text("previous_status"),
    newStatus: text("new_status"),
    metadata: text("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("landlord_subscription_events_sub_idx").on(table.subscriptionId, table.createdAt)],
);

export const serviceRequests = pgTable(
  "service_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id").references(() => landlordOrganizations.id, { onDelete: "set null" }),
    requesterUserId: uuid("requester_user_id").references(() => users.id, { onDelete: "set null" }),
    requesterPhone: text("requester_phone"),
    listingId: uuid("listing_id").references(() => listings.id, { onDelete: "set null" }),
    productKey: text("product_key").notNull(),
    status: text("status").notNull().default("submitted"),
    details: text("details"),
    requestedScope: text("requested_scope"),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("service_requests_org_idx").on(table.organizationId, table.status),
    index("service_requests_requester_idx").on(table.requesterPhone),
  ],
);

export const serviceQuotes = pgTable(
  "service_quotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceRequestId: uuid("service_request_id").references(() => serviceRequests.id, { onDelete: "set null" }),
    organizationId: uuid("organization_id").references(() => landlordOrganizations.id, { onDelete: "set null" }),
    customerUserId: uuid("customer_user_id").references(() => users.id, { onDelete: "set null" }),
    productKey: text("product_key").notNull(),
    scope: text("scope").notNull(),
    deliverables: text("deliverables").notNull().default("[]"),
    exclusions: text("exclusions").notNull().default("[]"),
    amountRwf: integer("amount_rwf").notNull(),
    currency: text("currency").notNull().default("RWF"),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    paymentTerms: text("payment_terms"),
    status: text("status").notNull().default("pending"),
    createdByStaffId: uuid("created_by_staff_id").references(() => staff.id, { onDelete: "set null" }),
    acceptedByUserId: uuid("accepted_by_user_id").references(() => users.id, { onDelete: "set null" }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    metadata: text("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("service_quotes_org_idx").on(table.organizationId, table.status)],
);

export const serviceOrders = pgTable(
  "service_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceRequestId: uuid("service_request_id").references(() => serviceRequests.id, { onDelete: "set null" }),
    quoteId: uuid("quote_id").references(() => serviceQuotes.id, { onDelete: "set null" }),
    organizationId: uuid("organization_id").references(() => landlordOrganizations.id, { onDelete: "set null" }),
    requesterUserId: uuid("requester_user_id").references(() => users.id, { onDelete: "set null" }),
    requesterPhone: text("requester_phone"),
    listingId: uuid("listing_id").references(() => listings.id, { onDelete: "set null" }),
    productKey: text("product_key").notNull(),
    status: text("status").notNull().default("submitted"),
    paymentStatus: text("payment_status").notNull().default("unpaid"),
    fulfillmentStatus: text("fulfillment_status").notNull().default("not_started"),
    amountRwf: integer("amount_rwf").notNull().default(0),
    currency: text("currency").notNull().default("RWF"),
    transactionId: uuid("transaction_id").references(() => billingTransactions.id, { onDelete: "set null" }),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, { onDelete: "set null" }),
    notes: text("notes"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("service_orders_org_idx").on(table.organizationId, table.status),
    index("service_orders_payment_idx").on(table.paymentStatus),
  ],
);

export const serviceOrderEvents = pgTable(
  "service_order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceOrderId: uuid("service_order_id").notNull().references(() => serviceOrders.id, { onDelete: "cascade" }),
    actorStaffId: uuid("actor_staff_id").references(() => staff.id, { onDelete: "set null" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    status: text("status").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("service_order_events_order_idx").on(table.serviceOrderId, table.createdAt)],
);

export const promotionCampaigns = pgTable(
  "promotion_campaigns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id").references(() => landlordOrganizations.id, { onDelete: "set null" }),
    productKey: text("product_key").notNull(),
    status: text("status").notNull().default("pending_payment"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    amountRwf: integer("amount_rwf").notNull().default(0),
    currency: text("currency").notNull().default("RWF"),
    transactionId: uuid("transaction_id").references(() => billingTransactions.id, { onDelete: "set null" }),
    placement: text("placement").notNull().default("search"),
    labelled: boolean("labelled").notNull().default(true),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("promotion_campaigns_listing_idx").on(table.listingId, table.status),
    index("promotion_campaigns_org_idx").on(table.organizationId),
    index("promotion_campaigns_ends_idx").on(table.endsAt),
  ],
);

export const contactCreditLedgers = pgTable(
  "contact_credit_ledgers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seekerPhone: text("seeker_phone").notNull(),
    delta: integer("delta").notNull(),
    balanceAfter: integer("balance_after"),
    reason: text("reason").notNull(),
    transactionId: uuid("transaction_id").references(() => billingTransactions.id, { onDelete: "set null" }),
    unlockId: uuid("unlock_id").references(() => unlocks.id, { onDelete: "set null" }),
    metadata: text("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("contact_credit_ledgers_phone_idx").on(table.seekerPhone, table.createdAt)],
);
export const systemErrorSeverityEnum = pgEnum("system_error_severity", [
  "critical",
  "high",
  "medium",
  "low",
]);

export const systemErrorStatusEnum = pgEnum("system_error_status", [
  "open",
  "investigating",
  "resolved",
  "ignored",
]);

export const systemErrorActorEnum = pgEnum("system_error_actor", [
  "admin",
  "user",
  "guest",
  "system",
]);

export const systemErrorCategoryEnum = pgEnum("system_error_category", [
  "admin_control",
  "auth",
  "navigation",
  "validation_user_input",
  "api_network",
  "ui_frontend",
  "database",
  "payment_billing",
  "third_party_integration",
  "system_server",
  "unknown",
]);

export const systemErrors = pgTable(
  "system_errors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fingerprint: text("fingerprint").notNull().unique(),
    actorType: systemErrorActorEnum("actor_type").notNull().default("system"),
    title: text("title").notNull(),
    category: systemErrorCategoryEnum("category").notNull().default("unknown"),
    severity: systemErrorSeverityEnum("severity").notNull().default("medium"),
    whatHappened: text("what_happened").notNull(),
    whyItHappened: text("why_it_happened").notNull(),
    whereItHappened: text("where_it_happened").notNull(),
    howToResolve: text("how_to_resolve").notNull(),
    actorContext: jsonb("actor_context").$type<Record<string, unknown>>().notNull().default({}),
    technicalDetails: jsonb("technical_details").$type<Record<string, unknown>>().notNull().default({}),
    occurrenceCount: integer("occurrence_count").notNull().default(1),
    affectedUsersCount: integer("affected_users_count").notNull().default(1),
    affectedActorIds: jsonb("affected_actor_ids").$type<string[]>().notNull().default([]),
    status: systemErrorStatusEnum("status").notNull().default("open"),
    wasRegression: boolean("was_regression").notNull().default(false),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    index("system_errors_status_last_seen_idx").on(table.status, table.lastSeenAt),
    index("system_errors_category_idx").on(table.category, table.lastSeenAt),
    index("system_errors_actor_idx").on(table.actorType, table.lastSeenAt),
    index("system_errors_severity_idx").on(table.severity, table.lastSeenAt),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actor: text("actor").notNull(),
    actorId: text("actor_id"),
    actorRole: text("actor_role"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    scopeProvince: integer("scope_province"),
    scopeDistrict: integer("scope_district"),
    reason: text("reason"),
    requestId: text("request_id"),
    result: text("result").notNull().default("success"),
    previousValue: text("previous_value"),
    newValue: text("new_value"),
    sessionContext: text("session_context"),
    metadata: text("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("audit_logs_created_idx").on(table.createdAt),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_actor_idx").on(table.actorId),
    index("audit_logs_action_idx").on(table.action),
  ],
);

export const listingsRelations = relations(listings, ({ many }) => ({
  media: many(listingMedia),
  unlocks: many(unlocks),
  reports: many(reports),
}));

export const listingMediaRelations = relations(listingMedia, ({ one }) => ({
  listing: one(listings, {
    fields: [listingMedia.listingId],
    references: [listings.id],
  }),
}));

export const unlocksRelations = relations(unlocks, ({ one }) => ({
  listing: one(listings, {
    fields: [unlocks.listingId],
    references: [listings.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  listing: one(listings, {
    fields: [reports.listingId],
    references: [listings.id],
  }),
}));

export const savedCollectionsRelations = relations(
  savedCollections,
  ({ many }) => ({
    properties: many(savedProperties),
  }),
);

export const savedPropertiesRelations = relations(
  savedProperties,
  ({ one }) => ({
    listing: one(listings, {
      fields: [savedProperties.listingId],
      references: [listings.id],
    }),
    collection: one(savedCollections, {
      fields: [savedProperties.collectionId],
      references: [savedCollections.id],
    }),
  }),
);

export const renterActivitiesRelations = relations(
  renterActivities,
  ({ many, one }) => ({
    events: many(renterActivityEvents),
    listing: one(listings, {
      fields: [renterActivities.listingId],
      references: [listings.id],
    }),
  }),
);

export const renterActivityEventsRelations = relations(
  renterActivityEvents,
  ({ one }) => ({
    activity: one(renterActivities, {
      fields: [renterActivityEvents.activityId],
      references: [renterActivities.id],
    }),
  }),
);



