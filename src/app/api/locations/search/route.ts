import { eq, ilike } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { districts, provinces, sectors } from "@/db/schema";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ data: [] });
  }
  const pattern = `%${q.slice(0, 40)}%`;

  const sectorRows = await db
    .select({
      name: sectors.name,
      sectorCode: sectors.code,
      districtCode: districts.code,
      districtName: districts.name,
      provinceCode: provinces.code,
      provinceName: provinces.name,
    })
    .from(sectors)
    .innerJoin(districts, eq(sectors.districtCode, districts.code))
    .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
    .where(ilike(sectors.name, pattern))
    .limit(8);

  type Suggestion = {
    kind: "sector" | "district";
    label: string;
    provinceCode: number;
    districtCode: number;
    sectorCode: string | null;
    provinceName: string;
    districtName: string;
  };

  const suggestions: Suggestion[] = sectorRows.map((row) => ({
    kind: "sector" as const,
    label: `${row.name}, ${row.districtName}`,
    provinceCode: row.provinceCode,
    districtCode: row.districtCode,
    sectorCode: row.sectorCode,
    provinceName: row.provinceName,
    districtName: row.districtName,
  }));

  if (suggestions.length < 4) {
    const districtRows = await db
      .select({
        name: districts.name,
        districtCode: districts.code,
        provinceCode: provinces.code,
        provinceName: provinces.name,
      })
      .from(districts)
      .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
      .where(ilike(districts.name, pattern))
      .limit(4);

    for (const row of districtRows) {
      if (
        suggestions.some(
          (item) =>
            item.districtCode === row.districtCode &&
            item.sectorCode == null,
        )
      ) {
        continue;
      }
      suggestions.push({
        kind: "district",
        label: `${row.name} district`,
        provinceCode: row.provinceCode,
        districtCode: row.districtCode,
        sectorCode: null,
        provinceName: row.provinceName,
        districtName: row.name,
      });
    }
  }

  return NextResponse.json({ data: suggestions.slice(0, 8) });
}
