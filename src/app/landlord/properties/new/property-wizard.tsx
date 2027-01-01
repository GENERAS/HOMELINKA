"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { LocationPicker } from "@/components/location-picker";
import { PROPERTY_TYPES } from "@/lib/listings";
import {
  ADVERTISER_RELATIONSHIPS,
  PAYMENT_FREQUENCIES,
  PROPERTY_CURRENCIES,
  PROPERTY_SUBTYPES,
} from "@/lib/property-details";
import {
  SHORT_STAY_AMENITIES,
  isLongTermMode,
  isShortStayMode,
  normalizeAccommodationMode,
  normalizeBookingMode,
  shortStayLabel,
  type AccommodationMode,
} from "@/lib/short-stay";

type MediaItem = { publicId: string; secureUrl: string };

type Draft = {
  id: string;
  step: number;
  data: Record<string, unknown>;
};

const FIELD =
  "min-h-10 w-full rounded-lg border border-[#D7DEDA] px-3 py-2 text-sm outline-none focus:border-[#087E73]";
const LABEL = "mb-1 block text-xs font-bold text-[#5C6964]";
const STEPS = [
  "Accommodation type",
  "Location",
  "Type",
  "Details",
  "Amenities",
  "Pricing",
  "Description",
  "Photos",
  "Owner",
  "Review",
];

const LONG_TERM_AMENITIES = [
  ["furnished", "Furnished"],
  ["isShared", "Shared accommodation"],
  ["hasWater", "Water"],
  ["hasElectricity", "Electricity"],
  ["hasInternet", "Internet"],
  ["hasKitchen", "Kitchen"],
  ["hasParking", "Parking"],
  ["privateBathroom", "Private bathroom"],
  ["privateToilet", "Private toilet"],
  ["fencedCompound", "Fenced compound"],
  ["tiledFloor", "Tiled floor"],
] as const;

function text(
  data: Record<string, unknown>,
  key: string,
  fallback = "",
): string {
  const value = data[key];
  if (value == null) return fallback;
  return String(value);
}

export function PropertyWizard({
  phone,
  landlordName,
  draft,
  memberships,
  listingId,
}: {
  phone: string;
  landlordName: string;
  draft: Draft | null;
  memberships: {
    id: string;
    name: string;
    role: string;
    status: string;
  }[];
  listingId?: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const data = draft?.data ?? {};
  const [step, setStep] = useState(
    Math.min(10, Math.max(1, Number(data.__step) || draft?.step || 1)),
  );
  const selectedMode: AccommodationMode = normalizeAccommodationMode(
    data.accommodationMode,
  );
  const [draftId, setDraftId] = useState<string | null>(draft?.id ?? null);
  const [media, setMedia] = useState<MediaItem[]>(
    Array.isArray(data.media)
      ? (data.media as MediaItem[]).filter(
          (item) =>
            item &&
            typeof item.publicId === "string" &&
            typeof item.secureUrl === "string",
        )
      : [],
  );
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const activeMemberships = memberships.filter(
    (membership) => membership.status === "active",
  );

  function fd() {
    return new FormData(formRef.current ?? undefined);
  }

  function gather() {
    const form = fd();
    const num = (key: string) => {
      const value = Number(form.get(key));
      return Number.isFinite(value) ? value : null;
    };
    const bool = (key: string) => form.get(key) === "on";
    const str = (key: string) =>
      String(form.get(key) ?? "").trim().slice(0, 2000);
    return {
      accommodationMode: normalizeAccommodationMode(form.get("accommodationMode")),
      shortStayAmenities: form
        .getAll("shortStayAmenity")
        .map((value) => String(value)),
      shortStayBookingMode: normalizeBookingMode(form.get("shortStayBookingMode")),
      shortStayEnabled: isShortStayMode(form.get("accommodationMode")),
      nightlyRateRwf: num("nightlyRateRwf"),
      weeklyRateRwf: num("weeklyRateRwf"),
      cleaningFeeRwf: num("cleaningFeeRwf"),
      maxGuests: num("maxGuests"),
      beds: num("beds"),
      minStayNights: num("minStayNights"),
      checkInTime: str("checkInTime"),
      checkOutTime: str("checkOutTime"),
      shortStayCancellationPolicy: str("shortStayCancellationPolicy"),
      title: str("title"),
      propertyType: str("propertyType"),
      propertySubtype: str("propertySubtype"),
      currency: str("currency") || "RWF",
      paymentFrequency: str("paymentFrequency") || "monthly",
      rooms: num("rooms"),
      advertiserRelationship: str("advertiserRelationship"),
      authorizationEvidenceRef: str("authorizationEvidenceRef"),
      provinceCode: num("provinceCode"),
      districtCode: num("districtCode"),
      sectorCode: str("sectorCode"),
      cellCode: num("cellCode"),
      villageCode: num("villageCode"),
      landmark: str("landmark"),
      popularArea: str("popularArea"),
      bedrooms: num("bedrooms"),
      bathrooms: num("bathrooms"),
      toilets: num("toilets"),
      propertyCondition: str("propertyCondition"),
      securityFeatures: str("securityFeatures"),
      accessibility: str("accessibility"),
      furnished: bool("furnished"),
      isShared: bool("isShared"),
      hasWater: bool("hasWater"),
      hasElectricity: bool("hasElectricity"),
      hasInternet: bool("hasInternet"),
      hasKitchen: bool("hasKitchen"),
      hasParking: bool("hasParking"),
      privateBathroom: bool("privateBathroom"),
      privateToilet: bool("privateToilet"),
      fencedCompound: bool("fencedCompound"),
      tiledFloor: bool("tiledFloor"),
      rentRwf: num("rentRwf"),
      depositMonths: num("depositMonths"),
      advancePaymentMonths: num("advancePaymentMonths"),
      utilityCostRwf: num("utilityCostRwf"),
      serviceChargeRwf: num("serviceChargeRwf"),
      otherChargesRwf: num("otherChargesRwf"),
      chargesDescription: str("chargesDescription"),
      publicDescription: str("publicDescription"),
      houseRules: str("houseRules"),
      hiddenDirections: str("hiddenDirections"),
      organizationId: str("organizationId") || null,
      confirmAccurate: bool("confirmAccurate"),
      confirmAuthorized: bool("confirmAuthorized"),
      confirmPhotos: bool("confirmPhotos"),
      confirmCosts: bool("confirmCosts"),
      confirmAvailable: bool("confirmAvailable"),
      media,
      __step: step,
    };
  }

  function validateStep(target: number): string | null {
    const form = fd();
    if (target === 1) {
      if (!["long_term", "short_stay", "both"].includes(String(form.get("accommodationMode") ?? ""))) {
        return "Choose whether this is a monthly rental, a short stay, or both.";
      }
    }
    if (target === 2) {
      if (
        !form.get("provinceCode") ||
        !form.get("districtCode") ||
        !form.get("sectorCode") ||
        !form.get("cellCode") ||
        !form.get("villageCode")
      ) {
        return "Select province, district, sector, cell and village.";
      }
    }
    if (target === 3) {
      if (!String(form.get("propertyType") ?? "")) {
        return "Choose the property type.";
      }
      if (String(form.get("title") ?? "").trim().length < 4) {
        return "Add a clear property title.";
      }
    }
    const mode = normalizeAccommodationMode(form.get("accommodationMode"));
    if (target === 5 && isShortStayMode(mode) && form.getAll("shortStayAmenity").length === 0) {
      return "Select at least one amenity in the Short-stay amenities section.";
    }
    if (target === 6) {
      if (isLongTermMode(mode)) {
        const rent = Number(form.get("rentRwf"));
        if (!Number.isInteger(rent) || rent <= 0) {
          return "Enter the monthly rent in RWF.";
        }
        const service = Number(form.get("serviceChargeRwf") ?? 0);
        const other = Number(form.get("otherChargesRwf") ?? 0);
        if (
          (service > 0 || other > 0) &&
          String(form.get("chargesDescription") ?? "").trim().length < 3
        ) {
          return "Describe compulsory service or other charges.";
        }
      }
      if (isShortStayMode(mode)) {
        const nightly = Number(form.get("nightlyRateRwf"));
        if (!Number.isInteger(nightly) || nightly <= 0) {
          return "Enter the nightly rate in RWF.";
        }
        const guests = Number(form.get("maxGuests"));
        if (!Number.isInteger(guests) || guests < 1) {
          return "Enter the maximum number of guests.";
        }
        const minStay = Number(form.get("minStayNights") ?? 1);
        if (!Number.isInteger(minStay) || minStay < 1) {
          return "Minimum stay must be at least 1 night.";
        }
      }
    }
    if (target === 7) {
      const description = String(form.get("publicDescription") ?? "").trim();
      if (description.length < 20) {
        return "Please add a short description so renters know what to expect.";
      }
      if (description.length > 2000) {
        return "Please make the description shorter (under 2,000 characters).";
      }
    }
    if (target === 8 && media.length < 5) {
      return "Upload at least 5 photographs.";
    }
    if (target === 9) {
      for (const key of [
        "confirmAccurate",
        "confirmAuthorized",
        "confirmPhotos",
        "confirmCosts",
        "confirmAvailable",
      ]) {
        if (form.get(key) !== "on") {
          return "Confirm all the submission declarations.";
        }
      }
    }
    return null;
  }

  function next() {
    setError(null);
    const problem = validateStep(step);
    if (problem) {
      setError(problem);
      return;
    }
    if (step === 9) setPreview(gather());
    setStep((value) => Math.min(10, value + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function back() {
    setError(null);
    setStep((value) => Math.max(1, value - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveDraft() {
    setBusy("draft");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/landlord/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId,
          step,
          data: { ...gather(), media },
        }),
      });
      if (!res.ok) {
        setError("Could not save the draft.");
        return;
      }
      const payload = (await res.json()) as { id?: string };
      if (payload.id) setDraftId(payload.id);
      setNotice("Draft saved. You can continue later from your dashboard.");
    } catch {
      setError("Network error while saving the draft.");
    } finally {
      setBusy(null);
    }
  }

  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const remaining = 20 - media.length;
      for (const file of Array.from(files).slice(0, remaining)) {
        const body = new FormData();
        body.set("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body });
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as {
            error?: string;
            detail?: string;
          } | null;
          setError(
            payload?.error === "upload_not_configured"
              ? "Photo uploads are not configured yet. Contact support."
              : payload?.error === "upload_failed" && payload?.detail
                ? `Photo could not be uploaded: ${payload.detail}`
                : payload?.error === "invalid_size"
                  ? "Photo is too large or empty. Use an image up to 10 MB."
                  : payload?.error === "invalid_type"
                    ? "Use a JPEG, PNG, or WebP photo."
                    : payload?.error === "verify_phone"
                      ? "Please sign in again, then try uploading."
                      : "One photograph could not be uploaded.",
          );
          break;
        }
        const photo = (await res.json()) as MediaItem;
        setMedia((current) => {
          if (current.some((item) => item.publicId === photo.publicId || item.secureUrl === photo.secureUrl)) {
            setError("Duplicate photograph skipped. Choose a different photo.");
            return current;
          }
          return [...current, photo].slice(0, 20);
        });
      }
    } catch {
      setError("Network error while uploading.");
    } finally {
      setUploading(false);
    }
  }

  async function replacePhoto(index: number, file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
          detail?: string;
        } | null;
        setError(
          payload?.error === "upload_failed" && payload?.detail
            ? `Photo could not be uploaded: ${payload.detail}`
            : "The replacement photograph could not be uploaded.",
        );
        return;
      }
      const photo = (await res.json()) as MediaItem;
      setMedia((current) =>
        current.map((item, itemIndex) => (itemIndex === index ? photo : item)),
      );
    } catch {
      setError("Network error while replacing the photograph.");
    } finally {
      setUploading(false);
    }
  }

  function movePhoto(index: number, direction: -1 | 1) {
    setMedia((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  function makeCover(index: number) {
    setMedia((current) => {
      if (index <= 0 || index >= current.length) return current;
      const copy = [...current];
      const [photo] = copy.splice(index, 1);
      copy.unshift(photo);
      return copy;
    });
  }

  async function submit() {
    setError(null);
    const problem = validateStep(9);
    if (problem) {
      setError(problem);
      setStep(9);
      return;
    }
    setBusy("submit");
    try {
      const res = await fetch(
        listingId
          ? `/api/landlord/listings/${listingId}`
          : "/api/landlord/listings",
        {
          method: listingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draftId,
            data: { ...gather(), media },
          }),
        },
      );
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
          details?: string;
          planName?: string;
          limit?: number;
        } | null;
          const details = payload?.details ? ` (${payload.details})` : "";
          setError(
            payload?.error === "invalid_input"
              ? `Please check the required fields and try again.${details}`
              : payload?.error === "photos_required"
                ? "Upload at least 5 photographs."
                : payload?.error === "short_stay_details_required"
                  ? "Complete the short-stay nightly rate, maximum guests and amenities."
              : payload?.error === "forbidden"
                ? "You do not have permission to submit a listing."
                : payload?.error === "listing_limit_reached"
                  ? `Your ${payload?.planName ?? "current"} plan allows ${typeof payload?.limit === "number" ? payload.limit : ""} active listing(s). Upgrade to add more.`
                : `Could not submit the listing.${details || (payload?.error ? ` (${payload.error})` : "")}`,
          );
        return;
      }
      const payload = (await res.json()) as { id?: string };
      router.replace(payload.id ? `/landlord/properties/${payload.id}` : "/landlord");
      router.refresh();
    } catch {
      setError("Network error while submitting.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#26332F]">{listingId ? "Edit property" : "Add a property"}</h1>
          <p className="mt-0.5 text-xs text-[#78847F]">
            Step {step} of {STEPS.length} · {STEPS[step - 1]}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void saveDraft()}
          disabled={busy === "draft"}
          className="min-h-10 rounded-lg border border-[#D7DEDA] px-4 text-sm font-semibold text-[#26332F] hover:bg-[#F7F8F7]"
        >
          {busy === "draft" ? "Saving…" : "Save draft"}
        </button>
      </div>

      <div className="mt-3 flex gap-1">
        {STEPS.map((label, index) => (
          <div
            key={label}
            title={label}
            className={`h-1.5 flex-1 rounded-full ${
              index + 1 <= step ? "bg-[#087E73]" : "bg-[#E5EAE7]"
            }`}
          />
        ))}
      </div>

      <form ref={formRef} onSubmit={(event) => event.preventDefault()}>
        <input type="hidden" name="landlordName" value={landlordName || "Landlord"} />
        <input type="hidden" name="landlordPhone" value={phone} />

        <section className={step === 1 ? "mt-5 space-y-3" : "hidden"}>
          <p className="text-sm text-[#78847F]">
            Choose how guests will book this place. We will show the right
            amenities and pricing fields for your choice.
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              {
                value: "long_term" as AccommodationMode,
                title: "Monthly rental",
                copy: "Long-term monthly lease with deposit and standard rental details.",
              },
              {
                value: "short_stay" as AccommodationMode,
                title: "Short stay",
                copy: "Nightly or weekly stays with guest-ready amenities and house rules.",
              },
              {
                value: "both" as AccommodationMode,
                title: "Both",
                copy: "Offer monthly rentals and short stays with separate pricing and amenities.",
              },
            ].map((option) => (
              <label
                key={option.value}
                className={`flex cursor-pointer flex-col rounded-xl border p-3 text-sm ${
                  selectedMode === option.value
                    ? "border-[#087E73] bg-[#EBF7F5]"
                    : "border-[#E5EAE7] bg-white"
                }`}
              >
                <span className="flex items-center gap-2 font-bold text-[#26332F]">
                  <input
                    type="radio"
                    name="accommodationMode"
                    value={option.value}
                    defaultChecked={selectedMode === option.value}
                    className="accent-[#087E73]"
                  />
                  {option.title}
                </span>
                <span className="mt-1 text-xs text-[#78847F]">{option.copy}</span>
              </label>
            ))}
          </div>
        </section>

        <section className={step === 2 ? "mt-5 space-y-3" : "hidden"}>
          <LocationPicker fieldClass={FIELD} labelClass={LABEL} defaults={{
            provinceCode: text(data, "provinceCode"),
            districtCode: text(data, "districtCode"),
            sectorCode: text(data, "sectorCode"),
            cellCode: text(data, "cellCode"),
            villageCode: text(data, "villageCode"),
          }} />
          <label className="block">
            <span className={LABEL}>Landmark (optional)</span>
            <input name="landmark" defaultValue={text(data, "landmark")} className={FIELD} />
          </label>
          <label className="block">
            <span className={LABEL}>Popular area (optional)</span>
            <input name="popularArea" defaultValue={text(data, "popularArea")} className={FIELD} />
          </label>
        </section>

        <section className={step === 3 ? "mt-5 space-y-3" : "hidden"}>
          <label className="block">
            <span className={LABEL}>Property type</span>
            <select name="propertyType" defaultValue={text(data, "propertyType")} className={FIELD}>
              <option value="">Select type</option>
              {PROPERTY_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>Property title</span>
            <input name="title" defaultValue={text(data, "title")} className={FIELD} placeholder="e.g. Quiet self-contained room in Kacyiru" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={LABEL}>Property subtype (optional)</span>
              <select name="propertySubtype" defaultValue={text(data, "propertySubtype")} className={FIELD}>
                <option value="">Select subtype</option>
                {PROPERTY_SUBTYPES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={LABEL}>Advertiser relationship</span>
              <select name="advertiserRelationship" defaultValue={text(data, "advertiserRelationship")} className={FIELD}>
                <option value="">Select relationship</option>
                {ADVERTISER_RELATIONSHIPS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className={LABEL}>Ownership or authorization evidence reference (optional)</span>
            <input name="authorizationEvidenceRef" defaultValue={text(data, "authorizationEvidenceRef")} className={FIELD} placeholder="e.g. signed owner authorization on file" />
          </label>
        </section>

        <section className={step === 4 ? "mt-5 space-y-3" : "hidden"}>
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              ["bedrooms", "Bedrooms"],
              ["bathrooms", "Bathrooms"],
              ["toilets", "Toilets"],
              ["rooms", "Rooms"],
            ].map(([key, label]) => (
              <label key={key} className="block">
                <span className={LABEL}>{label}</span>
                <input name={key} type="number" min={0} max={30} defaultValue={text(data, key)} className={FIELD} />
              </label>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={LABEL}>Property condition</span>
              <select name="propertyCondition" defaultValue={text(data, "propertyCondition")} className={FIELD}>
                <option value="">Select condition</option>
                <option value="new">New or recently built</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="needs_work">Needs repair</option>
              </select>
            </label>
            <label className="block">
              <span className={LABEL}>Security</span>
              <input name="securityFeatures" defaultValue={text(data, "securityFeatures")} className={FIELD} placeholder="e.g. gate, guard, fence" />
            </label>
          </div>
          <label className="block">
            <span className={LABEL}>Accessibility (optional)</span>
            <input name="accessibility" defaultValue={text(data, "accessibility")} className={FIELD} />
          </label>
        </section>

        <section className={step === 5 ? "mt-5 space-y-3" : "hidden"}>
          <p className="text-sm text-[#78847F]">
            Amenities for {shortStayLabel(selectedMode)}. Choose what your guests
            can actually use.
          </p>
          {isShortStayMode(selectedMode) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Short-stay amenities
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                {SHORT_STAY_AMENITIES.map((amenity) => (
                  <label key={amenity.value} className="flex min-h-11 items-center gap-2 rounded-lg border border-amber-200 bg-white px-2">
                    <input
                      type="checkbox"
                      name="shortStayAmenity"
                      value={amenity.value}
                      defaultChecked={Array.isArray(data.shortStayAmenities) && data.shortStayAmenities.includes(amenity.value)}
                    />
                    {amenity.label}
                  </label>
                ))}
              </div>
            </div>
          )}
          {isLongTermMode(selectedMode) && (
            <div className="rounded-xl border border-[#E5EAE7] bg-white p-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#5C6964]">
                Monthly rental amenities
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                {LONG_TERM_AMENITIES.map(([key, label]) => (
                  <label key={key} className="flex min-h-11 items-center gap-2 rounded-lg border border-[#E5EAE7] px-2">
                    <input type="checkbox" name={key} defaultChecked={Boolean(data[key])} />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className={step === 6 ? "mt-5 space-y-3" : "hidden"}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={LABEL}>Currency</span>
              <select name="currency" defaultValue={text(data, "currency") || "RWF"} className={FIELD}>
                {PROPERTY_CURRENCIES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={LABEL}>Payment frequency</span>
              <select name="paymentFrequency" defaultValue={text(data, "paymentFrequency") || "monthly"} className={FIELD}>
                {PAYMENT_FREQUENCIES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>
          </div>
          {isShortStayMode(selectedMode) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Short-stay pricing &amp; stay rules
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["nightlyRateRwf", "Nightly rate (RWF)", true],
                  ["weeklyRateRwf", "Weekly rate (RWF, optional)", false],
                  ["cleaningFeeRwf", "Cleaning fee (RWF, optional)", false],
                  ["minStayNights", "Minimum stay (nights)", true],
                  ["maxGuests", "Maximum guests", true],
                  ["beds", "Number of beds (optional)", false],
                ].map(([key, label, required]) => (
                  <label key={key as string} className="block">
                    <span className={LABEL}>{label}</span>
                    <input
                      name={key as string}
                      type="number"
                      min={0}
                      required={Boolean(required)}
                      defaultValue={text(data, key as string)}
                      className={FIELD}
                    />
                  </label>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={LABEL}>Check-in time</span>
                  <input name="checkInTime" type="time" defaultValue={text(data, "checkInTime")} className={FIELD} />
                </label>
                <label className="block">
                  <span className={LABEL}>Check-out time</span>
                  <input name="checkOutTime" type="time" defaultValue={text(data, "checkOutTime")} className={FIELD} />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={LABEL}>Booking mode</span>
                  <select name="shortStayBookingMode" defaultValue={text(data, "shortStayBookingMode") || "request"} className={FIELD}>
                    <option value="request">Request to book</option>
                    <option value="instant">Instant</option>
                  </select>
                </label>
                <label className="block">
                  <span className={LABEL}>Cancellation policy (optional)</span>
                  <input name="shortStayCancellationPolicy" defaultValue={text(data, "shortStayCancellationPolicy")} className={FIELD} />
                </label>
              </div>
            </div>
          )}
          {isLongTermMode(selectedMode) && (
            <div className="rounded-xl border border-[#E5EAE7] bg-white p-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#5C6964]">
                Monthly rental pricing
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["rentRwf", "Monthly rent (RWF)", true],
                  ["depositMonths", "Security deposit (months)", false],
                  ["advancePaymentMonths", "Advance payment (months)", false],
                  ["utilityCostRwf", "Utilities (RWF/month, optional)", false],
                  ["serviceChargeRwf", "Service charge (RWF/month, optional)", false],
                  ["otherChargesRwf", "Other compulsory charge (RWF, optional)", false],
                ].map(([key, label, required]) => (
                  <label key={key as string} className="block">
                    <span className={LABEL}>{label}</span>
                    <input
                      name={key as string}
                      type="number"
                      min={0}
                      required={Boolean(required)}
                      defaultValue={text(data, key as string)}
                      className={FIELD}
                    />
                  </label>
                ))}
              </div>
              <label className="block">
                <span className={LABEL}>Explain compulsory charges</span>
                <textarea name="chargesDescription" rows={3} defaultValue={text(data, "chargesDescription")} className={FIELD} />
              </label>
            </div>
          )}
        </section>

        <section className={step === 7 ? "mt-5 space-y-3" : "hidden"}>
          <label className="block">
            <span className={LABEL}>Property description</span>
            <p className="mt-1 text-xs text-[#78847F]">A few words is enough. Example: “2 rooms, water and electricity, near Remera bus stop.”</p>
            <textarea name="publicDescription" rows={6} defaultValue={text(data, "publicDescription")} className={FIELD} placeholder="Tell renters about the place..." />
          </label>
          <label className="block">
            <span className={LABEL}>House rules</span>
            <textarea name="houseRules" rows={3} defaultValue={text(data, "houseRules")} className={FIELD} />
          </label>
          <label className="block">
            <span className={LABEL}>Private directions (only shown after a paid unlock)</span>
            <textarea name="hiddenDirections" rows={3} defaultValue={text(data, "hiddenDirections")} className={FIELD} />
          </label>
        </section>

        <section className={step === 8 ? "mt-5 space-y-3" : "hidden"}>
          <p className="mt-0.5 text-xs text-[#78847F]">
            Upload 5–20 photos. The first photo is the cover. JPEG, PNG or WebP,
            up to 10 MB each.
          </p>
          <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-dashed border-[#D7DEDA] px-3 text-sm font-semibold">
            {uploading ? "Uploading…" : "Choose photos"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(event) => {
                void uploadFiles(event.target.files);
                event.currentTarget.value = "";
              }}
            />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {media.map((photo, index) => (
              <div key={`${photo.publicId}-${index}`} className="overflow-hidden rounded-xl border border-[#E5EAE7] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.secureUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                <div className="space-y-1 p-2">
                  <p className="text-xs font-semibold text-[#78847F]">
                    {index === 0 ? "Cover photo" : `Photo ${index + 1}`}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <button type="button" onClick={() => movePhoto(index, -1)} className="min-h-8 rounded border border-[#E5EAE7] px-1.5 text-xs">↑</button>
                    <button type="button" onClick={() => movePhoto(index, 1)} className="min-h-8 rounded border border-[#E5EAE7] px-1.5 text-xs">↓</button>
                    <button type="button" onClick={() => makeCover(index)} className="min-h-8 rounded border border-[#E5EAE7] px-1.5 text-xs">Cover</button>
                    <label className="inline-flex min-h-8 cursor-pointer items-center rounded border border-[#E5EAE7] px-1.5 text-xs">
                      Replace
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(event) => {
                          void replacePhoto(index, event.target.files?.[0]);
                          event.currentTarget.value = "";
                        }}
                      />
                    </label>
                    <button type="button" onClick={() => setMedia((current) => current.filter((_, i) => i !== index))} className="min-h-8 rounded border border-red-200 px-1.5 text-xs text-red-700">Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={step === 9 ? "mt-5 space-y-3" : "hidden"}>
          <div className="rounded-xl border border-[#E5EAE7] bg-white p-3 text-sm">
            <p className="font-semibold text-[#26332F]">Submitting as</p>
            <p className="text-[#78847F]">{landlordName || "Landlord"} · {phone}</p>
            {activeMemberships.length > 1 && (
              <label className="mt-2 block">
                <span className={LABEL}>Portfolio / organization</span>
                <select name="organizationId" defaultValue={text(data, "organizationId")} className={FIELD}>
                  {activeMemberships.map((membership) => (
                    <option key={membership.id} value={membership.id}>
                      {membership.name} ({membership.role})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {activeMemberships.length === 1 && (
              <input type="hidden" name="organizationId" value={activeMemberships[0].id} />
            )}
          </div>
          <div className="space-y-2 rounded-xl border border-[#E5EAE7] bg-white p-3 text-sm">
            {[
              ["confirmAccurate", "The information is accurate and the property is genuinely available."],
              ["confirmAuthorized", "I have permission to advertise this property."],
              ["confirmPhotos", "I own or have permission to use these photographs."],
              ["confirmCosts", "All compulsory rental costs are disclosed."],
              ["confirmAvailable", "I will keep availability up to date."],
            ].map(([key, label]) => (
              <label key={key} className="flex items-start gap-2">
                <input type="checkbox" name={key} defaultChecked={Boolean(data[key])} className="mt-1" />
                {label}
              </label>
            ))}
          </div>
          <p className="text-xs text-[#78847F]">
            Ownership is not automatically verified by submitting this listing.
          </p>
        </section>

        <section className={step === 10 ? "mt-5 space-y-3" : "hidden"}>
          <div className="rounded-xl border border-[#E5EAE7] bg-white p-4 text-sm">
            <h2 className="text-base font-bold text-[#26332F]">Review</h2>
            {preview ? (
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                <div><dt className="text-xs text-[#78847F]">Accommodation type</dt><dd className="font-semibold">{shortStayLabel(preview.accommodationMode)}</dd></div>
                <div><dt className="text-xs text-[#78847F]">Title</dt><dd className="font-semibold">{String(preview.title ?? "")}</dd></div>
                <div><dt className="text-xs text-[#78847F]">Type</dt><dd className="font-semibold">{String(preview.propertyType ?? "")}</dd></div>
                {isLongTermMode(preview.accommodationMode) && (
                  <div><dt className="text-xs text-[#78847F]">Monthly rent</dt><dd className="font-semibold">{Number(preview.rentRwf ?? 0).toLocaleString("en-US")} RWF</dd></div>
                )}
                {isShortStayMode(preview.accommodationMode) && (
                  <>
                    <div><dt className="text-xs text-[#78847F]">Nightly rate</dt><dd className="font-semibold">{Number(preview.nightlyRateRwf ?? 0).toLocaleString("en-US")} RWF</dd></div>
                    <div className="sm:col-span-2"><dt className="text-xs text-[#78847F]">Short-stay amenities</dt><dd className="font-semibold">{(Array.isArray(preview.shortStayAmenities) ? preview.shortStayAmenities : []).length} selected</dd></div>
                  </>
                )}
                <div><dt className="text-xs text-[#78847F]">Photos</dt><dd className="font-semibold">{media.length}</dd></div>
                <div className="sm:col-span-2"><dt className="text-xs text-[#78847F]">Description</dt><dd className="whitespace-pre-wrap">{String(preview.publicDescription ?? "")}</dd></div>
              </dl>
            ) : (
              <p className="mt-2 text-[#78847F]">Review your details before submission.</p>
            )}
          </div>
          <p className="text-xs text-[#78847F]">
            After submission the listing enters moderation and is not public
            until approved.
          </p>
        </section>

        {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

        <div className="mt-4 flex justify-between gap-2">
          <button type="button" onClick={back} disabled={step === 1} className="min-h-10 rounded-lg border border-[#D7DEDA] px-4 text-sm font-semibold disabled:opacity-40">
            Back
          </button>
          {step < STEPS.length ? (
            <button type="button" onClick={next} className="min-h-11 rounded-lg bg-[#087E73] px-5 text-sm font-semibold text-white">
              Continue
            </button>
          ) : (
            <button type="button" onClick={() => void submit()} disabled={busy === "submit"} className="min-h-11 rounded-lg bg-[#087E73] px-5 text-sm font-semibold text-white disabled:opacity-60">
              {busy === "submit" ? "Submitting…" : "Submit for review"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
