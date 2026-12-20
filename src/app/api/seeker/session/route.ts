import { NextResponse } from "next/server";

import {
  clearSeekerSession,
  getSeekerPhone,
} from "@/lib/seeker-session";

export async function GET() {
  const phone = await getSeekerPhone();
  return NextResponse.json({ phone });
}

export async function DELETE() {
  await clearSeekerSession();
  return NextResponse.json({ ok: true });
}
