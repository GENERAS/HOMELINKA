import { NextResponse } from "next/server";
import { getProvinceOptions } from "@/lib/locations-server";

export async function GET() {
  return NextResponse.json(
    { data: await getProvinceOptions() },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
