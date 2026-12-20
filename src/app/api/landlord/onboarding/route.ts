import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import {
  landlordOrganizations,
  termsAcceptances,
  users,
} from "@/db/schema";
import {
  LANDLORD_ACCOUNT_TYPES,
  LANDLORD_LISTING_RULES_VERSION,
  LANDLORD_PRIVACY_VERSION,
  LANDLORD_TERMS_VERSION,
  type LandlordAccountType,
} from "@/lib/landlord";
import { getSeekerPhone } from "@/lib/seeker-session";
import {
  addUserRole,
  ensureLandlordPortfolio,
  ensureUserForPhone,
} from "@/lib/users";

const ACCOUNT_TYPES = new Set<string>(
  LANDLORD_ACCOUNT_TYPES.map((item) => item.value),
);

export async function POST(req: Request) {
  const phone = await getSeekerPhone();
  if (!phone) {
    return NextResponse.json({ error: "phone_unverified" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const fullName = String(body.fullName ?? "").trim().slice(0, 120);
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
  const accountType = String(body.accountType ?? "owner");
  const organizationName = String(body.organizationName ?? "")
    .trim()
    .slice(0, 160);
  const preferredLanguage = ["rw", "en", "fr"].includes(
    String(body.preferredLanguage ?? ""),
  )
    ? String(body.preferredLanguage)
    : "rw";
  const contactPreference = ["phone", "email", "whatsapp"].includes(
    String(body.contactPreference ?? ""),
  )
    ? String(body.contactPreference)
    : "phone";

  if (fullName.length < 2) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  }
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  if (!ACCOUNT_TYPES.has(accountType)) {
    return NextResponse.json({ error: "invalid_account_type" }, { status: 400 });
  }
  if (body.termsAccepted !== true) {
    return NextResponse.json({ error: "terms_required" }, { status: 400 });
  }
  if (accountType === "organization" && organizationName.length < 2) {
    return NextResponse.json(
      { error: "organization_name_required" },
      { status: 400 },
    );
  }
  if (accountType === "representative") {
    return NextResponse.json(
      { error: "representative_invite_required" },
      { status: 400 },
    );
  }

  const user = await ensureUserForPhone(phone, { fullName, email });
  await db
    .update(users)
    .set({
      preferredLanguage,
      contactPreference,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  let organizationId: string | null = null;
  if (accountType === "owner" || accountType === "organization") {
    const portfolio = await ensureLandlordPortfolio(phone);
    organizationId = portfolio.organization.id;
    await addUserRole(user.id, "landlord", "landlord_onboarding");
    if (accountType === "organization") {
      await db
        .update(landlordOrganizations)
        .set({ name: organizationName, updatedAt: new Date() })
        .where(eq(landlordOrganizations.id, portfolio.organization.id));
    }
  } else {
    await addUserRole(user.id, "representative", "landlord_onboarding");
  }

  for (const document of [
    { type: "landlord_terms", version: LANDLORD_TERMS_VERSION },
    { type: "listing_rules", version: LANDLORD_LISTING_RULES_VERSION },
    { type: "privacy_notice", version: LANDLORD_PRIVACY_VERSION },
  ]) {
    await db
      .insert(termsAcceptances)
      .values({
        userId: user.id,
        documentType: document.type,
        documentVersion: document.version,
        metadata: JSON.stringify({ accountType, organizationId }),
      })
      .onConflictDoNothing();
  }

  return NextResponse.json({
    ok: true,
    accountType: accountType as LandlordAccountType,
    organizationId,
  });
}
