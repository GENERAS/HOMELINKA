import { eq, or } from "drizzle-orm";

import { db } from "@/db";
import {
  landlordMemberships,
  landlordOrganizations,
  listings,
  userRoles,
  users,
} from "@/db/schema";

export type AppUser = typeof users.$inferSelect;

function emailPlaceholder(email: string) {
  return `email:${email.toLowerCase()}`;
}

export async function ensureUserForIdentity(
  identity: { phoneNumber?: string | null; email?: string | null },
  input: { fullName?: string | null } = {},
): Promise<AppUser> {
  const phoneNumber = identity.phoneNumber?.trim() || null;
  const email = identity.email?.trim().toLowerCase() || null;
  if (!phoneNumber && !email) throw new Error("identity_required");

  const existing = await db.query.users.findFirst({
    where: phoneNumber && email
      ? or(eq(users.phoneNumber, phoneNumber), eq(users.email, email))
      : phoneNumber
        ? eq(users.phoneNumber, phoneNumber)
        : eq(users.email, email!),
  });

  if (existing) {
    const nextPhone =
      phoneNumber && existing.phoneNumber.startsWith("email:")
        ? phoneNumber
        : undefined;
    await db
      .update(users)
      .set({
        updatedAt: new Date(),
        ...(nextPhone ? { phoneNumber: nextPhone, phoneVerifiedAt: new Date() } : phoneNumber ? { phoneVerifiedAt: new Date() } : {}),
        ...(email ? { email, emailVerifiedAt: new Date() } : {}),
        ...(input.fullName?.trim() ? { fullName: input.fullName.trim() } : {}),
      })
      .where(eq(users.id, existing.id));
  } else {
    await db.insert(users).values({
      phoneNumber: phoneNumber ?? emailPlaceholder(email!),
      email,
      fullName: input.fullName?.trim() || null,
      phoneVerifiedAt: phoneNumber ? new Date() : null,
      emailVerifiedAt: email ? new Date() : null,
    }).onConflictDoNothing();
  }

  const user = await db.query.users.findFirst({
    where: phoneNumber && email
      ? or(eq(users.phoneNumber, phoneNumber), eq(users.email, email))
      : phoneNumber
        ? eq(users.phoneNumber, phoneNumber)
        : eq(users.email, email!),
  });
  if (!user) throw new Error("user_create_failed");

  await db
    .insert(userRoles)
    .values({ userId: user.id, role: "renter", createdBy: "otp_verification" })
    .onConflictDoNothing();

  return user;
}

export async function ensureUserForPhone(
  phoneNumber: string,
  input: { fullName?: string | null; email?: string | null } = {},
): Promise<AppUser> {
  return ensureUserForIdentity(
    { phoneNumber, email: input.email ?? null },
    { fullName: input.fullName ?? null },
  );
}

export async function addUserRole(
  userId: string,
  role: "renter" | "landlord" | "representative",
  createdBy: string,
) {
  await db
    .insert(userRoles)
    .values({ userId, role, createdBy })
    .onConflictDoNothing();
}

export async function ensureLandlordPortfolio(phoneNumber: string) {
  const user = await ensureUserForPhone(phoneNumber);
  await addUserRole(user.id, "landlord", "listing_submission");

  let organization = await db.query.landlordOrganizations.findFirst({
    where: eq(landlordOrganizations.ownerUserId, user.id),
    columns: { id: true, name: true, ownerUserId: true, status: true },
  });

  if (!organization) {
    const [created] = await db
      .insert(landlordOrganizations)
      .values({
        name: user.fullName ? `${user.fullName}'s portfolio` : "My portfolio",
        ownerUserId: user.id,
      })
      .returning({
        id: landlordOrganizations.id,
        name: landlordOrganizations.name,
        ownerUserId: landlordOrganizations.ownerUserId,
        status: landlordOrganizations.status,
      });
    organization = created;
  }

  await db
    .insert(landlordMemberships)
    .values({
      organizationId: organization.id,
      userId: user.id,
      role: "owner",
      status: "active",
      phoneNumber,
      acceptedAt: new Date(),
      invitedAt: new Date(),
    })
    .onConflictDoNothing();

  await db
    .update(listings)
    .set({
      landlordUserId: user.id,
      organizationId: organization.id,
    })
    .where(eq(listings.landlordPhone, phoneNumber));

  return { user, organization };
}

