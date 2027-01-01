import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listingDrafts, listingMedia } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { authorizeListingAction, getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }
  const { id } = await params;
  const auth = await authorizeListingAction(phone, id, "drafts.manage");
  if (!auth.allowed || !auth.listing) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const context = await getLandlordContext(phone);
  if (!context) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const listing = auth.listing;
  const media = await db
    .select({ publicId: listingMedia.cloudinaryPublicId, secureUrl: listingMedia.secureUrl })
    .from(listingMedia)
    .where(eq(listingMedia.listingId, listing.id))
    .orderBy(asc(listingMedia.sortOrder));

  const data = {
    accommodationMode: listing.accommodationMode,
    shortStayAmenities: listing.shortStayAmenities,
    shortStayBookingMode: listing.shortStayBookingMode,
    nightlyRateRwf: listing.nightlyRateRwf,
    weeklyRateRwf: listing.weeklyRateRwf,
    cleaningFeeRwf: listing.cleaningFeeRwf,
    maxGuests: listing.maxGuests,
    beds: listing.beds,
    minStayNights: listing.minStayNights,
    checkInTime: listing.checkInTime,
    checkOutTime: listing.checkOutTime,
    shortStayCancellationPolicy: listing.shortStayCancellationPolicy,
    title: listing.title,
    propertyType: listing.propertyType,
    propertySubtype: listing.propertySubtype,
    currency: listing.currency,
    paymentFrequency: listing.paymentFrequency,
    rooms: listing.rooms,
    advertiserRelationship: listing.advertiserRelationship,
    authorizationEvidenceRef: listing.authorizationEvidenceRef,
    provinceCode: listing.provinceCode,
    districtCode: listing.districtCode,
    sectorCode: listing.sectorCode,
    cellCode: listing.cellCode,
    villageCode: listing.villageCode,
    landmark: listing.landmark,
    popularArea: listing.popularArea,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    toilets: listing.toilets,
    propertyCondition: listing.propertyCondition,
    securityFeatures: listing.securityFeatures,
    accessibility: listing.accessibility,
    furnished: listing.furnished,
    isShared: listing.isShared,
    hasWater: listing.hasWater,
    hasElectricity: listing.hasElectricity,
    hasInternet: listing.hasInternet,
    hasKitchen: listing.hasKitchen,
    hasParking: listing.hasParking,
    privateBathroom: listing.privateBathroom,
    privateToilet: listing.privateToilet,
    fencedCompound: listing.fencedCompound,
    tiledFloor: listing.tiledFloor,
    rentRwf: listing.rentRwf,
    depositMonths: listing.depositMonths,
    advancePaymentMonths: listing.advancePaymentMonths,
    utilityCostRwf: listing.utilityCostRwf,
    serviceChargeRwf: listing.serviceChargeRwf,
    otherChargesRwf: listing.otherChargesRwf,
    chargesDescription: listing.chargesDescription,
    publicDescription: listing.publicDescription,
    houseRules: listing.houseRules,
    hiddenDirections: listing.hiddenDirections,
    organizationId: listing.organizationId,
    media: media.map((item) => ({ publicId: item.publicId, secureUrl: item.secureUrl })),
  };

  const [draft] = await db
    .insert(listingDrafts)
    .values({
      userId: context.user.id,
      organizationId: listing.organizationId,
      listingId: listing.id,
      step: 1,
      data: JSON.stringify(data),
    })
    .returning({ id: listingDrafts.id });

  await writeAudit({
    actor: `landlord:${phone}`,
    action: "landlord.listing_duplicated_as_draft",
    entityType: "listing",
    entityId: listing.id,
    metadata: { draftId: draft.id },
  });

  return NextResponse.json({ ok: true, draftId: draft.id });
}
