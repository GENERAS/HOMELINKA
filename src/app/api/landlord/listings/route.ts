import { and, eq, gte } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  blockedPhones,
  listingDrafts,
  listingMedia,
  listings,
  moderationCases,
  notifications,
  termsAcceptances,
  verificationCases,
} from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { assertCanCreateListing } from "@/lib/billing/service";
import {
  LANDLORD_LISTING_RULES_VERSION,
  LANDLORD_PRIVACY_VERSION,
  LANDLORD_TERMS_VERSION,
  MAX_PROPERTY_DESCRIPTION,
  MAX_PROPERTY_PHOTOS,
  MIN_PROPERTY_PHOTOS,
} from "@/lib/landlord";
import {
  authorizeOrganizationCreate,
  getLandlordContext,
} from "@/lib/landlord-auth";
import { resolveLocation } from "@/lib/locations-server";
import { PROPERTY_TYPES, propertyTypeLabel } from "@/lib/listings";
import {
  dedupeMedia,
  normalizeAdvertiserRelationship,
  normalizeCurrency,
  normalizePaymentFrequency,
  normalizePropertySubtype,
} from "@/lib/property-details";
import {
  isLongTermMode,
  isShortStayMode,
  normalizeAccommodationMode,
  normalizeBookingMode,
  normalizeShortStayAmenities,
} from "@/lib/short-stay";
import { getSeekerPhone } from "@/lib/seeker-session";

const PROPERTY_VALUES: readonly string[] = PROPERTY_TYPES.map((item) => item.value);
const CONFIRMATIONS = [
  "confirmAccurate",
  "confirmAuthorized",
  "confirmPhotos",
  "confirmCosts",
  "confirmAvailable",
] as const;

function optionalText(value: unknown, max: number): string | null {
  if (value == null) return null;
  const result = String(value).trim();
  return result ? result.slice(0, max) : null;
}

function optionalInteger(
  value: unknown,
  min: number,
  max: number,
): number | null {
  if (value == null || value === "") return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max
    ? number
    : null;
}

function flag(value: unknown): boolean {
  return value === true || value === "true" || value === "on" || value === 1;
}

function mediaItems(value: unknown): { publicId: string; secureUrl: string }[] {
  if (!Array.isArray(value)) return [];
  const items: { publicId: string; secureUrl: string }[] = [];
  for (const raw of value) {
    if (raw == null || typeof raw !== "object") continue;
    const item = raw as { publicId?: unknown; secureUrl?: unknown };
    const publicId = String(item.publicId ?? "").trim().slice(0, 200);
    const secureUrl = String(item.secureUrl ?? "").trim().slice(0, 500);
    if (
      publicId &&
      /^https:\/\/res\.cloudinary\.com\//.test(secureUrl) &&
      items.length < MAX_PROPERTY_PHOTOS
    ) {
      items.push({ publicId, secureUrl });
    }
  }
  return dedupeMedia(items);
}

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }
  const context = await getLandlordContext(phone);
  if (!context) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const data = body.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const input = data as Record<string, unknown>;

  const requestedOrg =
    typeof input.organizationId === "string" ? input.organizationId : null;
  const activeMemberships = context.memberships.filter(
    (membership) =>
      membership.status === "active" &&
      membership.organizationStatus === "active",
  );
  const organization =
    activeMemberships.find(
      (membership) => membership.organizationId === requestedOrg,
    ) ??
    activeMemberships.find((membership) => membership.role === "owner") ??
    activeMemberships[0];
  if (!organization) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const authorized = await authorizeOrganizationCreate(
    phone,
    organization.organizationId,
  );
  if (!authorized.allowed) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const blocked = await db.query.blockedPhones.findFirst({
    where: eq(blockedPhones.phoneNumber, phone),
    columns: { phoneNumber: true },
  });
  if (blocked) {
    return NextResponse.json({ error: "blocked" }, { status: 403 });
  }

  const location = await resolveLocation({
    provinceCode: input.provinceCode,
    districtCode: input.districtCode,
    sectorCode: input.sectorCode,
    cellCode: input.cellCode,
    villageCode: input.villageCode,
  });
  if (!location) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const propertyType = String(input.propertyType ?? "");
  if (!PROPERTY_VALUES.includes(propertyType)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const accommodationMode = normalizeAccommodationMode(input.accommodationMode);
  const shortStay = isShortStayMode(accommodationMode);
  const longTerm = isLongTermMode(accommodationMode);
  const rentRwf = longTerm ? Number(input.rentRwf) : 0;
  if (longTerm && (!Number.isInteger(rentRwf) || rentRwf <= 0 || rentRwf > 5_000_000)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const nightlyRateRwf = optionalInteger(input.nightlyRateRwf, 0, 5_000_000);
  const weeklyRateRwf = optionalInteger(input.weeklyRateRwf, 0, 50_000_000);
  const cleaningFeeRwf = optionalInteger(input.cleaningFeeRwf, 0, 5_000_000);
  const maxGuests = optionalInteger(input.maxGuests, 1, 100);
  const beds = optionalInteger(input.beds, 0, 100);
  const minStayNights = optionalInteger(input.minStayNights, 1, 365) ?? 1;
  const checkInTime = optionalText(input.checkInTime, 20);
  const checkOutTime = optionalText(input.checkOutTime, 20);
  const shortStayBookingMode = normalizeBookingMode(input.shortStayBookingMode);
  const shortStayCancellationPolicy = optionalText(input.shortStayCancellationPolicy, 500);
  const shortStayAmenities = shortStay
    ? normalizeShortStayAmenities(input.shortStayAmenities)
    : [];
  if (
    shortStay &&
    (!nightlyRateRwf ||
      nightlyRateRwf <= 0 ||
      !maxGuests ||
      shortStayAmenities.length === 0)
  ) {
    return NextResponse.json({ error: "short_stay_details_required" }, { status: 400 });
  }
  const publicDescription = optionalText(
    input.publicDescription,
    MAX_PROPERTY_DESCRIPTION,
  );
  if (!publicDescription || publicDescription.length < 20) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  for (const key of CONFIRMATIONS) {
    if (input[key] !== true) {
      return NextResponse.json({ error: "terms_required" }, { status: 400 });
    }
  }
  const media = mediaItems(input.media);
  if (media.length < MIN_PROPERTY_PHOTOS) {
    return NextResponse.json({ error: "photos_required" }, { status: 400 });
  }

  const limitCheck = await assertCanCreateListing(organization.organizationId);
  if (!limitCheck.ok) {
    return NextResponse.json({ error: limitCheck.error, limit: limitCheck.limit, planName: limitCheck.planName }, { status: 403 });
  }
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const possibleDuplicate = longTerm
    ? await db.query.listings.findFirst({
        where: and(
          eq(listings.organizationId, organization.organizationId),
          eq(listings.sectorCode, location.sectorCode),
          eq(listings.rentRwf, rentRwf),
          gte(listings.createdAt, monthAgo),
        ),
        columns: { id: true },
      })
    : undefined;

  const title = String(input.title ?? "").trim().slice(0, 140) ||
    `${propertyTypeLabel(propertyType)} in ${location.sectorName}`;

  const [row] = await db
    .insert(listings)
    .values({
      title,
      neighborhood: location.sectorName,
      provinceCode: location.provinceCode,
      provinceName: location.provinceName,
      districtCode: location.districtCode,
      districtName: location.districtName,
      sectorCode: location.sectorCode,
      sectorName: location.sectorName,
      cellCode: location.cellCode,
      cellName: location.cellName,
      villageCode: location.villageCode,
      villageName: location.villageName,
      propertyType,
      propertySubtype: normalizePropertySubtype(input.propertySubtype),
      currency: normalizeCurrency(input.currency),
      paymentFrequency: normalizePaymentFrequency(input.paymentFrequency),
      rooms: optionalInteger(input.rooms, 0, 100),
      advertiserRelationship: normalizeAdvertiserRelationship(input.advertiserRelationship),
      authorizationEvidenceRef: optionalText(input.authorizationEvidenceRef, 200),
      rentRwf,
      depositMonths: optionalInteger(input.depositMonths, 0, 24) ?? 1,
      advancePaymentMonths:
        optionalInteger(input.advancePaymentMonths, 0, 12) ?? 0,
      utilityCostRwf: optionalInteger(input.utilityCostRwf, 0, 2_000_000),
      serviceChargeRwf: optionalInteger(input.serviceChargeRwf, 0, 2_000_000),
      otherChargesRwf: optionalInteger(input.otherChargesRwf, 0, 2_000_000),
      chargesDescription: optionalText(input.chargesDescription, 600),
      landmark: optionalText(input.landmark, 120),
      popularArea: optionalText(input.popularArea, 120),
      houseRules: optionalText(input.houseRules, 1000),
      publicDescription,
      hiddenDirections: optionalText(input.hiddenDirections, 1000),
      bedrooms: optionalInteger(input.bedrooms, 0, 30),
      bathrooms: optionalInteger(input.bathrooms, 0, 30),
      toilets: optionalInteger(input.toilets, 0, 30),
      propertyCondition: optionalText(input.propertyCondition, 40),
      securityFeatures: optionalText(input.securityFeatures, 300),
      accessibility: optionalText(input.accessibility, 300),
      furnished: flag(input.furnished),
      isShared: flag(input.isShared),
      hasWater: flag(input.hasWater),
      hasElectricity: flag(input.hasElectricity),
      hasInternet: flag(input.hasInternet),
      hasKitchen: flag(input.hasKitchen),
      hasParking: flag(input.hasParking),
      privateBathroom: flag(input.privateBathroom),
      privateToilet: flag(input.privateToilet),
      fencedCompound: flag(input.fencedCompound),
      tiledFloor: flag(input.tiledFloor),
      landlordName: context.user.fullName ?? "Landlord",
      landlordPhone: phone,
      landlordUserId: context.user.id,
      organizationId: organization.organizationId,
      landlordVerifiedAt: new Date(),
      lastVerifiedAt: new Date(),
      flagged: Boolean(possibleDuplicate),
      flagReason: possibleDuplicate ? "possible_duplicate" : null,
      accommodationMode,
      nightlyRateRwf: shortStay ? nightlyRateRwf : null,
      weeklyRateRwf: shortStay ? weeklyRateRwf : null,
      cleaningFeeRwf: shortStay ? cleaningFeeRwf : null,
      maxGuests: shortStay ? maxGuests : null,
      beds: shortStay ? beds : null,
      checkInTime: shortStay ? checkInTime : null,
      checkOutTime: shortStay ? checkOutTime : null,
      minStayNights: shortStay ? minStayNights : 1,
      shortStayBookingMode: shortStay ? shortStayBookingMode : "request",
      shortStayCancellationPolicy: shortStay ? shortStayCancellationPolicy : null,
      shortStayAmenities,
      shortStayEnabled: shortStay,
      status: "pending",
    })
    .returning({ id: listings.id, manageToken: listings.manageToken });

  if (media.length > 0) {
    await db.insert(listingMedia).values(
      media.map((item, index) => ({
        listingId: row.id,
        cloudinaryPublicId: item.publicId,
        secureUrl: item.secureUrl,
        sortOrder: index,
      })),
    );
  }

  await Promise.all([
    db.insert(moderationCases).values({
      listingId: row.id,
      status: "pending",
      reason: "new_listing",
      previousStatus: "draft",
      newStatus: "pending",
    }),
    db.insert(verificationCases).values({
      listingId: row.id,
      userId: context.user.id,
      subjectType: "property",
      status: "submitted",
      evidenceSummary: "Awaiting property verification review.",
    }),
    db.insert(notifications).values({
      userId: context.user.id,
      phoneNumber: phone,
      type: "listing_submitted",
      title: "Listing submitted for review",
      body: `${title} is now in moderation. We will notify you when it is approved or needs changes.`,
    }),
    ...["landlord_terms", "listing_rules", "privacy_notice"].map(
      (documentType) =>
        db
          .insert(termsAcceptances)
          .values({
            userId: context.user.id,
            documentType,
            documentVersion:
              documentType === "landlord_terms"
                ? LANDLORD_TERMS_VERSION
                : documentType === "listing_rules"
                  ? LANDLORD_LISTING_RULES_VERSION
                  : LANDLORD_PRIVACY_VERSION,
            metadata: JSON.stringify({
              organizationId: organization.organizationId,
              listingId: row.id,
            }),
          })
          .onConflictDoNothing(),
    ),
  ]);

  if (typeof body.draftId === "string" && body.draftId) {
    await db
      .delete(listingDrafts)
      .where(
        and(
          eq(listingDrafts.id, body.draftId),
          eq(listingDrafts.userId, context.user.id),
        ),
      );
  }

  await writeAudit({
    actor: phone,
    actorId: context.user.id,
    actorRole: organization.role,
    action: "listing.submitted",
    entityType: "listing",
    entityId: row.id,
    scopeProvince: location.provinceCode,
    scopeDistrict: location.districtCode,
    result: "success",
    newValue: { status: "pending", organizationId: organization.organizationId },
    metadata: { photos: media.length, flagged: Boolean(possibleDuplicate) },
  });

  return NextResponse.json(
    {
      ok: true,
      id: row.id,
      manageToken: row.manageToken,
      status: "pending",
    },
    { status: 201 },
  );
}

