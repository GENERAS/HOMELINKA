import { NextResponse } from "next/server";
import { getSectorOptions } from "@/lib/locations-server";

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("district");
  const districtCode = raw ? Number(raw) : Number.NaN;
  if (!Number.isInteger(districtCode)) {
    return NextResponse.json({ error: "Invalid district" }, { status: 400 });
  }
  return NextResponse.json(
    { data: await getSectorOptions(districtCode) },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
