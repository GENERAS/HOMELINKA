import { eq } from "drizzle-orm";

import { db } from "@/db";
import {
  landlordMemberships,
  landlordOrganizations,
  listings,
  userRoles,
  users,
} from "@/db/schema";

export type AppUser = typeof users.$inferSelect;

export async function ensureUserForPhone(
  phoneNumber: string,
  input: { fullName?: string | null; email?: string | null } = {},
): Promise<AppUser> {
  await db
    .insert(users)
    .values({
      phoneNumber,
      fullName: input.fullName?.trim() || null,
      email: input.email?.trim().toLowerCase() || null,
      phoneVerifiedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: users.phoneNumber,
      set: {
        updatedAt: new Date(),
        ...(input.fullName?.trim() ? { fullName: input.fullName.trim() } : {}),
        ...(input.email?.trim()
          ? { email: input.email.trim().toLowerCase() }
          : {}),
      },
    });

  const user = await db.query.users.findFirst({
    where: eq(users.phoneNumber, phoneNumber),
  });
  if (!user) throw new Error("user_create_failed");

  await db
    .insert(userRoles)
    .values({ userId: user.id, role: "renter", createdBy: "phone_verification" })
    .onConflictDoNothing();

  return user;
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
