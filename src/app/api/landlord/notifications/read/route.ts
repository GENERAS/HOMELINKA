import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }
  const context = await getLandlordContext(phone);
  if (!context) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  let body: { id?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const id = typeof body.id === "string" ? body.id : null;
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, context.user.id),
        isNull(notifications.readAt),
        id ? eq(notifications.id, id) : undefined,
      ),
    );
  return NextResponse.json({ ok: true });
}
