import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { cells, districts, provinces, sectors, villages } from "@/db/schema";
import type {
  CellOption,
  DistrictOption,
  ProvinceOption,
  ResolvedLocation,
  SectorOption,
  VillageOption,
} from "@/lib/locations-types";

export type {
  CellOption,
  DistrictOption,
  ProvinceOption,
  ResolvedLocation,
  SectorOption,
  VillageOption,
};

export async function getProvinceOptions(): Promise<ProvinceOption[]> {
  return db
    .select({ code: provinces.code, name: provinces.name })
    .from(provinces)
    .orderBy(asc(provinces.name));
}

export async function getDistrictOptions(
  provinceCode?: number,
): Promise<DistrictOption[]> {
  const base = db
    .select({
      code: districts.code,
      name: districts.name,
      provinceCode: districts.provinceCode,
      provinceName: provinces.name,
    })
    .from(districts)
    .innerJoin(provinces, eq(districts.provinceCode, provinces.code));

  if (provinceCode != null) {
    return base
      .where(eq(districts.provinceCode, provinceCode))
      .orderBy(asc(districts.name));
  }
  return base.orderBy(asc(districts.name));
}

export async function getSectorOptions(
  districtCode: number,
): Promise<SectorOption[]> {
  return db
    .select({
      code: sectors.code,
      name: sectors.name,
      districtCode: sectors.districtCode,
      districtName: districts.name,
    })
    .from(sectors)
    .innerJoin(districts, eq(sectors.districtCode, districts.code))
    .where(eq(sectors.districtCode, districtCode))
    .orderBy(asc(sectors.name));
}

export async function getCellOptions(
  sectorCode: string,
): Promise<CellOption[]> {
  return db
    .select({
      code: cells.code,
      name: cells.name,
      sectorCode: cells.sectorCode,
      sectorName: sectors.name,
    })
    .from(cells)
    .innerJoin(sectors, eq(cells.sectorCode, sectors.code))
    .where(eq(cells.sectorCode, sectorCode))
    .orderBy(asc(cells.name));
}

export async function getVillageOptions(
  cellCode: number,
): Promise<VillageOption[]> {
  return db
    .select({
      code: villages.code,
      name: villages.name,
      cellCode: villages.cellCode,
      cellName: cells.name,
    })
    .from(villages)
    .innerJoin(cells, eq(villages.cellCode, cells.code))
    .where(eq(villages.cellCode, cellCode))
    .orderBy(asc(villages.name));
}

export async function resolveLocation(input: {
  provinceCode: unknown;
  districtCode: unknown;
  sectorCode: unknown;
  cellCode: unknown;
  villageCode: unknown;
}): Promise<ResolvedLocation | null> {
  const provinceCode = Number(input.provinceCode);
  const districtCode = Number(input.districtCode);
  const cellCode = Number(input.cellCode);
  const villageCode = Number(input.villageCode);
  const sectorCode =
    typeof input.sectorCode === "string" ? input.sectorCode.trim() : "";

  if (
    !Number.isInteger(provinceCode) ||
    !Number.isInteger(districtCode) ||
    !Number.isInteger(cellCode) ||
    !Number.isInteger(villageCode) ||
    !sectorCode
  ) {
    return null;
  }

  const rows = await db
    .select({
      provinceCode: provinces.code,
      provinceName: provinces.name,
      districtCode: districts.code,
      districtName: districts.name,
      sectorCode: sectors.code,
      sectorName: sectors.name,
      cellCode: cells.code,
      cellName: cells.name,
      villageCode: villages.code,
      villageName: villages.name,
    })
    .from(villages)
    .innerJoin(cells, eq(villages.cellCode, cells.code))
    .innerJoin(sectors, eq(cells.sectorCode, sectors.code))
    .innerJoin(districts, eq(sectors.districtCode, districts.code))
    .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
    .where(
      and(
        eq(provinces.code, provinceCode),
        eq(districts.code, districtCode),
        eq(sectors.code, sectorCode),
        eq(cells.code, cellCode),
        eq(villages.code, villageCode),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}
