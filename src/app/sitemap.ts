import { eq, inArray } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";

import { db } from "@/db";
import { districts, listings, provinces, sectors } from "@/db/schema";
import { getSiteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const base = getSiteUrl();

  const [provinceRows, districtRows, sectorRows, listingRows] =
    await Promise.all([
      db
        .select({ slug: provinces.slug })
        .from(provinces)
        .orderBy(provinces.name),
      db
        .select({
          provinceSlug: provinces.slug,
          districtSlug: districts.slug,
        })
        .from(districts)
        .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
        .orderBy(districts.name),
      db
        .select({
          provinceSlug: provinces.slug,
          districtSlug: districts.slug,
          sectorSlug: sectors.slug,
        })
        .from(sectors)
        .innerJoin(districts, eq(sectors.districtCode, districts.code))
        .innerJoin(provinces, eq(districts.provinceCode, provinces.code))
        .orderBy(sectors.name),
      db
        .select({ id: listings.id, createdAt: listings.createdAt })
        .from(listings)
        .where(inArray(listings.status, ["available"])),
    ]);

  const now = new Date();

  const infoPages = [
    { path: "/about", priority: 0.4 },
    { path: "/contact", priority: 0.4 },
    { path: "/for-landlords", priority: 0.6 },
    { path: "/faq", priority: 0.5 },
    { path: "/how-it-works", priority: 0.6 },
    { path: "/pricing", priority: 0.5 },
    { path: "/property-types", priority: 0.7 },
    { path: "/safety", priority: 0.5 },
    { path: "/safety/verification", priority: 0.5 },
  ];

  return [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${base}/areas`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/map`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${base}/help`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${base}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    ...infoPages.map((page) => ({
      url: `${base}${page.path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: page.priority,
    })),
    ...provinceRows
      .filter((row) => row.slug)
      .map((row) => ({
        url: `${base}/${row.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ...districtRows
      .filter((row) => row.provinceSlug && row.districtSlug)
      .map((row) => ({
        url: `${base}/${row.provinceSlug}/${row.districtSlug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ...sectorRows
      .filter(
        (row) => row.provinceSlug && row.districtSlug && row.sectorSlug,
      )
      .map((row) => ({
        url: `${base}/${row.provinceSlug}/${row.districtSlug}/${row.sectorSlug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ...listingRows.map((row) => ({
      url: `${base}/listings/${row.id}`,
      lastModified: row.createdAt,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}

