import { NextResponse } from "next/server";
import { getVillageOptions } from "@/lib/locations-server";

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("cell");
  const cellCode = raw ? Number(raw) : Number.NaN;
  if (!Number.isInteger(cellCode)) {
    return NextResponse.json({ error: "Invalid cell" }, { status: 400 });
  }
  return NextResponse.json(
    { data: await getVillageOptions(cellCode) },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
