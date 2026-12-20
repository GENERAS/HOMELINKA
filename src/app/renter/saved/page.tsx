import { desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  listings,
  savedCollections,
  savedProperties,
} from "@/db/schema";
import { getSeekerPhone } from "@/lib/seeker-session";

import { PageHeader } from "../ui";
import { SavedManager, type CollectionItem, type SavedItem } from "./saved-manager";

export const metadata = { title: "Saved properties" };

export default async function SavedPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string }>;
}) {
  const [phone, params] = await Promise.all([getSeekerPhone(), searchParams]);
  if (!phone) return null;

  const [savedRows, collections] = await Promise.all([
    db
      .select({
        id: savedProperties.id,
        listingId: savedProperties.listingId,
        title: savedProperties.titleSnapshot,
        rent: savedProperties.rentSnapshot,
        area: savedProperties.areaSnapshot,
        image: savedProperties.imageSnapshot,
        note: savedProperties.note,
        collectionId: savedProperties.collectionId,
        savedAt: savedProperties.createdAt,
        currentStatus: listings.status,
      })
      .from(savedProperties)
      .leftJoin(listings, eq(savedProperties.listingId, listings.id))
      .where(eq(savedProperties.seekerPhone, phone))
      .orderBy(desc(savedProperties.createdAt)),
    db
      .select({
        id: savedCollections.id,
        name: savedCollections.name,
        count: sql<number>`count(${savedProperties.id})::int`,
      })
      .from(savedCollections)
      .leftJoin(
        savedProperties,
        eq(savedProperties.collectionId, savedCollections.id),
      )
      .where(eq(savedCollections.seekerPhone, phone))
      .groupBy(savedCollections.id)
      .orderBy(savedCollections.name),
  ]);

  const items: SavedItem[] = savedRows.map((row) => ({
    id: row.id,
    listingId: row.listingId,
    title: row.title,
    rent: row.rent,
    area: row.area,
    image: row.image,
    note: row.note,
    collectionId: row.collectionId,
    savedAt: row.savedAt.toISOString(),
    currentStatus: row.currentStatus,
  }));
  const collectionItems: CollectionItem[] = collections.map((collection) => ({
    id: collection.id,
    name: collection.name,
    count: Number(collection.count),
  }));
  const initialCollection =
    params.collection && collectionItems.some((c) => c.id === params.collection)
      ? params.collection
      : "all";

  return (
    <>
      <PageHeader
        eyebrow="Discover"
        title="Saved properties"
        description="Your shortlist, private notes and collections. Compare up to four homes side by side."
      />
      <div className="px-4 py-5 sm:px-6 lg:px-8">
        <SavedManager
          items={items}
          collections={collectionItems}
          initialCollection={initialCollection}
        />
      </div>
    </>
  );
}
