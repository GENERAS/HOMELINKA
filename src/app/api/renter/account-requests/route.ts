import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { accountRequests } from "@/db/schema";
import { getSeekerPhone } from "@/lib/seeker-session";

const TYPES = new Set([
  "delete_account",
  "export_data",
  "correct_data",
  "deactivate",
]);

export async function GET() {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const items = await db.query.accountRequests.findMany({
    where: eq(accountRequests.seekerPhone, phone),
    orderBy: [desc(accountRequests.createdAt)],
    limit: 20,
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { type?: string; details?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const type = String(body.type ?? "");
  if (!TYPES.has(type)) {
    return NextResponse.json({ error: "invalid_type" }, { status: 400 });
  }
  const details =
    typeof body.details === "string"
      ? body.details.trim().slice(0, 2000) || null
      : null;

  const recent = await db.query.accountRequests.findFirst({
    where: eq(accountRequests.seekerPhone, phone),
    orderBy: [desc(accountRequests.createdAt)],
    columns: { type: true, status: true, createdAt: true },
  });
  const recentlyRequested =
    recent &&
    recent.type === type &&
    recent.status === "pending" &&
    Date.now() - recent.createdAt.getTime() < 60 * 60 * 1000;
  if (recentlyRequested) {
    return NextResponse.json({ ok: true, pending: true });
  }

  await db.insert(accountRequests).values({ seekerPhone: phone, type, details });
  return NextResponse.json({ ok: true });
}
