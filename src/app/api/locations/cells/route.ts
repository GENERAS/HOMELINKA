import { NextResponse } from "next/server";
import { getCellOptions } from "@/lib/locations-server";

export async function GET(request: Request) {
  const sectorCode = new URL(request.url).searchParams.get("sector")?.trim();
  if (!sectorCode) {
    return NextResponse.json({ error: "Invalid sector" }, { status: 400 });
  }
  return NextResponse.json(
    { data: await getCellOptions(sectorCode) },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
