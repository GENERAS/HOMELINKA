import { NextResponse } from "next/server";

import { db } from "@/db";
import { searchEvents } from "@/db/schema";
import { getSeekerSession } from "@/lib/seeker-session";

function optionalInt(value: unknown): number | null {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const query = String(body.q ?? "").trim().slice(0, 120);
  const sectorCode = body.sectorCode
    ? String(body.sectorCode).slice(0, 20)
    : null;
  const propertyType = body.propertyType
    ? String(body.propertyType).slice(0, 40)
    : null;
  const resultCount = Math.max(
    0,
    Math.min(100000, optionalInt(body.resultCount) ?? 0),
  );
  const session = await getSeekerSession();
  const phone = session?.channel === "phone" ? session.value : null;

  await db.insert(searchEvents).values({
    query: query || null,
    provinceCode: optionalInt(body.provinceCode),
    districtCode: optionalInt(body.districtCode),
    sectorCode,
    cellCode: optionalInt(body.cellCode),
    villageCode: optionalInt(body.villageCode),
    propertyType,
    minRentRwf: optionalInt(body.minRent),
    maxRentRwf: optionalInt(body.maxRent),
    resultCount,
    seekerPhone: phone,
    filters: JSON.stringify(body).slice(0, 2000),
  });

  return NextResponse.json({ ok: true });
}

