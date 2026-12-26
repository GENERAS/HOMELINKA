import { NextResponse } from "next/server";

import {
  clearSeekerSession,
  getSeekerSession,
} from "@/lib/seeker-session";

export async function GET() {
  const session = await getSeekerSession();
  return NextResponse.json({ phone: session?.channel === "phone" ? session.value : null, session });
}

export async function DELETE() {
  await clearSeekerSession();
  return NextResponse.json({ ok: true });
}


