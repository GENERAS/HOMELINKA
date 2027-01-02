import { ilike } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { districts, provinces, sectors } from "@/db/schema";
import { isValidRwandaCoordinates } from "@/lib/geo";
import { checkSearchRateLimit } from "@/lib/search-rate-limit";

type NominatimAddress = {
  suburb?: string;
  neighbourhood?: string;
  city_district?: string;
  town?: string;
  village?: string;
  city?: string;
  county?: string;
  state?: string;
  country?: string;
};

type NominatimResponse = {
  display_name?: string;
  address?: NominatimAddress;
};

function clean(value: string | undefined): string | undefined {
  const text = value?.trim();
  return text ? text.slice(0, 80) : undefined;
}

export async function GET(req: Request) {
  const limited = checkSearchRateLimit(req, "location_reverse");
  if (limited) return limited;

  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat"));
  const lng = Number(url.searchParams.get("lng"));
  if (!isValidRwandaCoordinates(lat, lng)) {
    return NextResponse.json({ error: "invalid_coordinates" }, { status: 400 });
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=16&lat=${lat}&lon=${lng}`,
      {
        headers: {
          "User-Agent": "HomeLinka/1.0 (rental marketplace; contact support@homelinka.rw)",
          "Accept-Language": "en",
        },
        next: { revalidate: 86400 },
      },
    );
    if (!response.ok) {
      return NextResponse.json({ locality: null }, { status: 200 });
    }

    const data = (await response.json()) as NominatimResponse;
    const address = data.address ?? {};
    const local =
      clean(address.suburb) ??
      clean(address.neighbourhood) ??
      clean(address.city_district) ??
      clean(address.village) ??
      clean(address.town);
    const city = clean(address.city) ?? clean(address.county);
    const state = clean(address.state);
    const locality =
      [local, city ?? state].filter(Boolean).join(", ") ||
      clean(data.display_name?.split(",")[0]) ||
      null;

    const stateName = state ?? city;
    let provinceCode: number | null = null;
    let districtCode: number | null = null;
    let sectorCode: string | null = null;

    if (stateName) {
      const province = await db.query.provinces.findFirst({
        where: ilike(provinces.name, stateName),
        columns: { code: true },
      });
      if (province) provinceCode = province.code;
    }

    if (city) {
      const district = await db.query.districts.findFirst({
        where: ilike(districts.name, city),
        columns: { code: true, provinceCode: true },
      });
      if (district) {
        districtCode = district.code;
        provinceCode = district.provinceCode;
      }
    }

    if (local && districtCode != null) {
      const sector = await db.query.sectors.findFirst({
        where: ilike(sectors.name, local),
        columns: { code: true },
      });
      if (sector) sectorCode = sector.code;
    }

    return NextResponse.json({
      locality,
      provinceCode,
      districtCode,
      sectorCode,
    });
  } catch {
    return NextResponse.json({ locality: null }, { status: 200 });
  }
}
