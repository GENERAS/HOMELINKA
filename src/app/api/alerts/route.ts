import { NextResponse } from "next/server";

import { createAreaAlert } from "@/lib/alerts";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const phone = normalizePhone(String(body.phone ?? ""));
  if (!isRwandanPhone(phone)) {
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  }

  const provinceCode = Number(body.provinceCode);
  const districtCode = Number(body.districtCode);
  const sectorCode = body.sectorCode ? String(body.sectorCode) : null;
  const cellCode = body.cellCode ? Number(body.cellCode) : null;
  const villageCode = body.villageCode ? Number(body.villageCode) : null;

  if (
    !Number.isInteger(provinceCode) ||
    !Number.isInteger(districtCode) ||
    (cellCode != null && !Number.isInteger(cellCode)) ||
    (villageCode != null && !Number.isInteger(villageCode))
  ) {
    return NextResponse.json({ error: "invalid_area" }, { status: 400 });
  }

  if (villageCode != null && cellCode == null) {
    return NextResponse.json({ error: "invalid_area" }, { status: 400 });
  }

  const result = await createAreaAlert({
    phoneNumber: phone,
    provinceCode,
    districtCode,
    sectorCode,
    cellCode,
    villageCode,
  });

  return NextResponse.json(
    { ok: true, duplicate: result.duplicate },
    { status: result.duplicate ? 200 : 201 },
  );
}
