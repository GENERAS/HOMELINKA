import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { listings, reports, unlocks } from "@/db/schema";
import { REPORT_CATEGORIES, reasonForCategory } from "@/lib/renter";
import { getSeekerSession } from "@/lib/seeker-session";
import { isRwandanPhone, normalizePhone } from "@/lib/phone";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REASONS = [
  "already_taken",
  "broker_commission",
  "inaccurate_info",
] as const;
const CATEGORIES = new Set<string>(
  REPORT_CATEGORIES.map((category) => category.value),
);

export async function GET() {
  const session = await getSeekerSession();
  const phone = session?.channel === "phone" ? session.value : null;
  if (!phone) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: reports.id,
      listingId: reports.listingId,
      category: reports.category,
      reason: reports.reason,
      details: reports.details,
      evidence: reports.evidence,
      seekerStatus: reports.seekerStatus,
      resolutionNote: reports.resolutionNote,
      createdAt: reports.createdAt,
      resolvedAt: reports.resolvedAt,
      listingTitle: listings.title,
    })
    .from(reports)
    .leftJoin(listings, eq(reports.listingId, listings.id))
    .where(eq(reports.seekerPhone, phone))
    .orderBy(desc(reports.createdAt));

  return NextResponse.json({ items: rows });
}

export async function POST(req: Request) {
  let payload: {
    listingId?: string;
    phone?: string;
    reason?: string;
    category?: string;
    details?: string;
    evidence?: string;
  };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const listingId = String(payload.listingId ?? "");
  const session = await getSeekerSession();
  const sessionPhone = session?.channel === "phone" ? session.value : null;
  const bodyPhone = normalizePhone(String(payload.phone ?? ""));
  const phone = sessionPhone ?? (isRwandanPhone(bodyPhone) ? bodyPhone : null);
  if (!phone || !UUID_RE.test(listingId)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const category = CATEGORIES.has(String(payload.category))
    ? String(payload.category)
    : null;
  const legacyReason = REASONS.find((reason) => reason === payload.reason);
  if (!category && !legacyReason) {
    return NextResponse.json({ error: "invalid_reason" }, { status: 400 });
  }

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
    columns: { id: true },
  });
  if (!listing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (!category) {
    const unlock = await db.query.unlocks.findFirst({
      where: and(
        eq(unlocks.seekerPhone, phone),
        eq(unlocks.listingId, listingId),
        eq(unlocks.status, "completed"),
      ),
      columns: { id: true },
    });
    if (!unlock) {
      return NextResponse.json({ error: "must_unlock" }, { status: 403 });
    }
  }

  const resolvedCategory = category ?? "inaccurate_listing";
  const reason =
    legacyReason ?? reasonForCategory(resolvedCategory);
  const details =
    typeof payload.details === "string"
      ? payload.details.trim().slice(0, 3000) || null
      : null;
  const evidence =
    typeof payload.evidence === "string" &&
    /^https?:\/\//i.test(payload.evidence.trim())
      ? payload.evidence.trim().slice(0, 600)
      : null;

  await db.insert(reports).values({
    listingId,
    seekerPhone: phone,
    reason,
    category: resolvedCategory,
    details,
    evidence,
    adminStatus: "open",
    seekerStatus: "submitted",
  });

  if (reason === "already_taken" || resolvedCategory === "inaccurate_listing") {
    await db
      .update(listings)
      .set({ status: "under_review" })
      .where(and(eq(listings.id, listingId), eq(listings.status, "available")));
  }

  return NextResponse.json({ ok: true });
}



