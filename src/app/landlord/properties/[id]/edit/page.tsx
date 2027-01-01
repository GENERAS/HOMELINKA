import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { listingMedia } from "@/db/schema";
import { getLandlordContext, authorizeListingAction } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { PropertyWizard } from "../../new/property-wizard";

async function EditProperty({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const { id } = await params;
  const authorization = await authorizeListingAction(
    phone,
    id,
    "properties.edit",
  );
  if (!authorization.allowed || !authorization.listing) notFound();
  const listing = authorization.listing;
  const [media, context] = await Promise.all([
    db.query.listingMedia.findMany({
      where: eq(listingMedia.listingId, listing.id),
      orderBy: [listingMedia.sortOrder],
    }),
    getLandlordContext(phone),
  ]);
  if (!context) redirect("/landlord/onboarding");

  return (
    <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 xl:px-8">
      <PropertyWizard
        phone={phone}
        landlordName={context.user.fullName ?? ""}
        listingId={listing.id}
        memberships={context.memberships.map((membership) => ({
          id: membership.organizationId,
          name: membership.organizationName,
          role: membership.role,
          status: membership.status,
        }))}
        draft={{
          id: "",
          step: 1,
          data: {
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
            confirmAccurate: true,
            confirmAuthorized: true,
            confirmPhotos: true,
            confirmCosts: true,
            confirmAvailable: true,
            media: media.map((photo) => ({
              publicId: photo.cloudinaryPublicId,
              secureUrl: photo.secureUrl,
            })),
          },
        }}
      />
    </main>
  );
}

export default function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <EditProperty params={params} />
    </Suspense>
  );
}
