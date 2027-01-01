import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  listingDrafts,
  listingMedia,
  listings,
  moderationCases,
  notifications,
} from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import {
  MAX_PROPERTY_DESCRIPTION,
  MAX_PROPERTY_PHOTOS,
  MIN_PROPERTY_PHOTOS,
} from "@/lib/landlord";
import { authorizeListingAction } from "@/lib/landlord-auth";
import { resolveLocation } from "@/lib/locations-server";
import { PROPERTY_TYPES } from "@/lib/listings";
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

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }
  const { id } = await params;
  const authorization = await authorizeListingAction(
    phone,
    id,
    "properties.edit",
  );
  if (!authorization.allowed || !authorization.listing) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const listing = authorization.listing;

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
  const accommodationMode = normalizeAccommodationMode(input.accommodationMode);
  const shortStay = isShortStayMode(accommodationMode);
  const longTerm = isLongTermMode(accommodationMode);
  const rentRwf = longTerm ? Number(input.rentRwf) : 0;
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
  const publicDescription = optionalText(
    input.publicDescription,
    MAX_PROPERTY_DESCRIPTION,
  );
  if (
    !PROPERTY_VALUES.includes(propertyType) ||
    (longTerm &&
      (!Number.isInteger(rentRwf) || rentRwf <= 0 || rentRwf > 5_000_000)) ||
    (shortStay &&
      (!nightlyRateRwf ||
        nightlyRateRwf <= 0 ||
        !maxGuests ||
        shortStayAmenities.length === 0)) ||
    !publicDescription ||
    publicDescription.length < 20
  ) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  const media = mediaItems(input.media);
  if (media.length < MIN_PROPERTY_PHOTOS) {
    return NextResponse.json({ error: "photos_required" }, { status: 400 });
  }

  const title = String(input.title ?? "").trim().slice(0, 140) ||
    listing.title;
  await db
    .update(listings)
    .set({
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
      archivedAt: null,
      moderationNote: null,
      lastVerifiedAt: new Date(),
    })
    .where(eq(listings.id, listing.id));

  await db.delete(listingMedia).where(eq(listingMedia.listingId, listing.id));
  await db.insert(listingMedia).values(
    media.map((item, index) => ({
      listingId: listing.id,
      cloudinaryPublicId: item.publicId,
      secureUrl: item.secureUrl,
      sortOrder: index,
    })),
  );

  await Promise.all([
    db.insert(moderationCases).values({
      listingId: listing.id,
      status: "pending",
      reason:
        listing.status === "requires_correction"
          ? "correction_resubmitted"
          : "listing_edited",
      previousStatus: listing.status,
      newStatus: "pending",
    }),
    db.insert(notifications).values({
      userId: listing.landlordUserId,
      phoneNumber: phone,
      type: "listing_resubmitted",
      title: "Updated listing sent for review",
      body: `${title} was updated and is now awaiting moderation.`,
    }),
    typeof body.draftId === "string" && body.draftId
      ? db
          .delete(listingDrafts)
          .where(eq(listingDrafts.id, body.draftId))
      : Promise.resolve(),
  ]);

  await writeAudit({
    actor: phone,
    actorId: listing.landlordUserId,
    actorRole: authorization.isOwner ? "owner" : "representative",
    action: "listing.edited",
    entityType: "listing",
    entityId: listing.id,
    scopeProvince: location.provinceCode,
    scopeDistrict: location.districtCode,
    previousValue: {
      status: listing.status,
      title: listing.title,
      rentRwf: listing.rentRwf,
      neighborhood: listing.neighborhood,
    },
    newValue: {
      status: "pending",
      title,
      rentRwf,
      neighborhood: location.sectorName,
    },
    metadata: {
      photos: media.length,
      priceChanged: listing.rentRwf !== rentRwf,
    },
  });

  return NextResponse.json({ ok: true, id: listing.id, status: "pending" });
}
