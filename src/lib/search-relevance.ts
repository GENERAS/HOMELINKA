import { desc, sql, type SQL } from "drizzle-orm";

import { listings } from "@/db/schema";

export type SearchRelevanceFields = {
  title: string;
  neighborhood?: string | null;
  commonArea?: string | null;
  landmark?: string | null;
  popularArea?: string | null;
  sectorName?: string | null;
  cellName?: string | null;
  villageName?: string | null;
  districtName?: string | null;
  publicDescription?: string | null;
};

const TEXT_FIELDS: [keyof SearchRelevanceFields, number][] = [
  ["title", 10],
  ["landmark", 7],
  ["neighborhood", 6],
  ["popularArea", 6],
  ["commonArea", 5],
  ["sectorName", 4],
  ["cellName", 4],
  ["villageName", 4],
  ["districtName", 3],
  ["publicDescription", 2],
];

const SQL_FIELDS: [SQL, number][] = [
  [sql`${listings.title}`, 10],
  [sql`${listings.landmark}`, 7],
  [sql`${listings.neighborhood}`, 6],
  [sql`${listings.popularArea}`, 6],
  [sql`${listings.commonArea}`, 5],
  [sql`${listings.sectorName}`, 4],
  [sql`${listings.cellName}`, 4],
  [sql`${listings.villageName}`, 4],
  [sql`${listings.districtName}`, 3],
  [sql`${listings.publicDescription}`, 2],
];

export function searchTerms(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((term) => term.length >= 2)
    .slice(0, 6);
}

export function scoreSearchRelevance(
  listing: SearchRelevanceFields,
  query: string,
): number {
  const terms = searchTerms(query);
  if (terms.length === 0) return 0;

  const fields = TEXT_FIELDS.map(([key, weight]) => [
    String(listing[key] ?? "").toLowerCase(),
    weight,
  ] as const);
  const haystack = fields.map(([text]) => text).join(" ");

  let score = 0;
  for (const [text, weight] of fields) {
    if (!text) continue;
    for (const term of terms) {
      if (text.includes(term)) score += weight;
    }
  }
  if (terms.every((term) => haystack.includes(term))) score += 12;
  if (haystack.includes(query.trim().toLowerCase())) score += 8;
  return score;
}

export function sqlRelevanceRank(query: string): SQL {
  const terms = searchTerms(query);
  if (terms.length === 0) return sql`0`;

  const allText = sql`concat_ws(' ', ${sql.join(
    SQL_FIELDS.map(([column]) => column),
    sql`, `,
  )})`;

  const parts: SQL[] = terms.flatMap((term) => {
    const pattern = `%${term}%`;
    return SQL_FIELDS.map(([column, weight]) =>
      sql`(case when ${column} ilike ${pattern} then ${weight} else 0 end)`,
    );
  });

  parts.push(
    sql`(case when ${sql.join(
      terms.map((term) => sql`${allText} ilike ${`%${term}%`}`),
      sql` and `,
    )} then 12 else 0 end)`,
  );
  parts.push(
    sql`(case when ${allText} ilike ${`%${query.trim().slice(0, 80)}%`} then 8 else 0 end)`,
  );

  return sql`(${sql.join(parts, sql` + `)})`;
}

export function relevanceOrder(query: string | undefined): SQL[] {
  if (!query) return [];
  return [
    desc(sqlRelevanceRank(query)),
    desc(listings.isFeatured),
    sql`${listings.lastVerifiedAt} desc nulls last`,
    desc(listings.createdAt),
  ];
}
