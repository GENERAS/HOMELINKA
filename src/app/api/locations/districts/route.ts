import { NextResponse } from "next/server";
import { getDistrictOptions } from "@/lib/locations-server";

export async function GET(request: Request) {
  const value = new URL(request.url).searchParams.get("province");
  const provinceCode = value ? Number(value) : undefined;
  if (value && !Number.isInteger(provinceCode)) {
    return NextResponse.json({ error: "Invalid province" }, { status: 400 });
  }
  return NextResponse.json(
    { data: await getDistrictOptions(provinceCode) },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
