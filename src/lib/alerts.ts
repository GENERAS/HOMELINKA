import { and, eq, inArray, isNull, or } from "drizzle-orm";

import { db } from "@/db";
import { areaAlerts } from "@/db/schema";
import { sendSms } from "./notify";
import { getSiteUrl } from "./site";

export type AlertArea = {
  provinceCode: number;
  districtCode: number;
  sectorCode?: string | null;
  cellCode?: number | null;
  villageCode?: number | null;
};

export type CreateAlertInput = AlertArea & { phoneNumber: string };

export async function createAreaAlert(input: CreateAlertInput) {
  const existing = await db
    .select({ id: areaAlerts.id })
    .from(areaAlerts)
    .where(
      and(
        eq(areaAlerts.phoneNumber, input.phoneNumber),
        eq(areaAlerts.isActive, true),
        eq(areaAlerts.provinceCode, input.provinceCode),
        eq(areaAlerts.districtCode, input.districtCode),
        input.sectorCode
          ? eq(areaAlerts.sectorCode, input.sectorCode)
          : isNull(areaAlerts.sectorCode),
        input.cellCode != null
          ? eq(areaAlerts.cellCode, input.cellCode)
          : isNull(areaAlerts.cellCode),
        input.villageCode != null
          ? eq(areaAlerts.villageCode, input.villageCode)
          : isNull(areaAlerts.villageCode),
      ),
    )
    .limit(1);

  if (existing[0]) {
    return { id: existing[0].id, duplicate: true };
  }

  const [created] = await db
    .insert(areaAlerts)
    .values({
      phoneNumber: input.phoneNumber,
      provinceCode: input.provinceCode,
      districtCode: input.districtCode,
      sectorCode: input.sectorCode ?? null,
      cellCode: input.cellCode ?? null,
      villageCode: input.villageCode ?? null,
    })
    .returning({ id: areaAlerts.id });

  return { id: created.id, duplicate: false };
}

export async function notifyMatchingAlerts(
  area: AlertArea,
  label: string,
): Promise<number> {
  const sector = area.sectorCode ?? "__none__";
  const cell = area.cellCode ?? -1;
  const village = area.villageCode ?? -1;

  const matches = await db
    .select({
      id: areaAlerts.id,
      phoneNumber: areaAlerts.phoneNumber,
    })
    .from(areaAlerts)
    .where(
      and(
        eq(areaAlerts.isActive, true),
        eq(areaAlerts.provinceCode, area.provinceCode),
        eq(areaAlerts.districtCode, area.districtCode),
        or(
          isNull(areaAlerts.sectorCode),
          eq(areaAlerts.sectorCode, sector),
        ),
        or(isNull(areaAlerts.cellCode), eq(areaAlerts.cellCode, cell)),
        or(
          isNull(areaAlerts.villageCode),
          eq(areaAlerts.villageCode, village),
        ),
      ),
    );

  if (matches.length === 0) return 0;

  await db
    .update(areaAlerts)
    .set({ isActive: false, notifiedAt: new Date() })
    .where(
      inArray(
        areaAlerts.id,
        matches.map((m) => m.id),
      ),
    );

  const message = `HomeLinka: new rooms are now live in ${label}. See them: ${getSiteUrl()}/?province=${area.provinceCode}&district=${area.districtCode}`;
  await Promise.all(matches.map((m) => sendSms(m.phoneNumber, message)));

  return matches.length;
}
