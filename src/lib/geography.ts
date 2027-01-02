export type CuratedPlace = {
  name: string;
  kind: "landmark" | "popular_area";
  province: string;
  district: string;
  aliases?: string[];
};

export const CURATED_PLACES: readonly CuratedPlace[] = [
  { name: "Kigali Convention Centre", kind: "landmark", province: "Kigali City", district: "Gasabo", aliases: ["KCC"] },
  { name: "Kigali Heights", kind: "landmark", province: "Kigali City", district: "Nyarugenge" },
  { name: "Remera", kind: "popular_area", province: "Kigali City", district: "Gasabo" },
  { name: "Kimihurura", kind: "popular_area", province: "Kigali City", district: "Gasabo" },
  { name: "Kacyiru", kind: "popular_area", province: "Kigali City", district: "Gasabo" },
  { name: "Nyarutarama", kind: "popular_area", province: "Kigali City", district: "Gasabo" },
  { name: "Kimironko", kind: "popular_area", province: "Kigali City", district: "Gasabo" },
  { name: "Kibagabaga", kind: "popular_area", province: "Kigali City", district: "Gasabo" },
  { name: "Gacuriro", kind: "popular_area", province: "Kigali City", district: "Gasabo" },
  { name: "Giporoso", kind: "popular_area", province: "Kigali City", district: "Gasabo" },
  { name: "Nyamirambo", kind: "popular_area", province: "Kigali City", district: "Nyarugenge" },
  { name: "Kiyovu", kind: "popular_area", province: "Kigali City", district: "Nyarugenge" },
  { name: "Muhima", kind: "popular_area", province: "Kigali City", district: "Nyarugenge" },
  { name: "Kicukiro Centre", kind: "popular_area", province: "Kigali City", district: "Kicukiro", aliases: ["Kicukiro"] },
  { name: "Kagarama", kind: "popular_area", province: "Kigali City", district: "Kicukiro" },
  { name: "Gatenga", kind: "popular_area", province: "Kigali City", district: "Kicukiro" },
  { name: "Niboye", kind: "popular_area", province: "Kigali City", district: "Kicukiro" },
  { name: "Masaka", kind: "popular_area", province: "Kigali City", district: "Kicukiro" },
  { name: "Huye", kind: "popular_area", province: "Southern Province", district: "Huye", aliases: ["Butare"] },
  { name: "Musanze", kind: "popular_area", province: "Northern Province", district: "Musanze", aliases: ["Ruhengeri"] },
  { name: "Rubavu", kind: "popular_area", province: "Western Province", district: "Rubavu", aliases: ["Gisenyi"] },
  { name: "Rusizi", kind: "popular_area", province: "Western Province", district: "Rusizi", aliases: ["Cyangugu"] },
  { name: "Rwamagana", kind: "popular_area", province: "Eastern Province", district: "Rwamagana" },
  { name: "Kayonza", kind: "popular_area", province: "Eastern Province", district: "Kayonza" },
];

export type PlaceSuggestion = {
  kind: "landmark" | "popular_area";
  label: string;
  name: string;
  provinceName: string;
  districtName: string;
};

export function searchCuratedPlaces(query: string, limit = 6): PlaceSuggestion[] {
  const term = query.trim().toLowerCase();
  if (term.length < 2) return [];
  const matches: (PlaceSuggestion & { rank: number })[] = [];

  for (const place of CURATED_PLACES) {
    const names = [place.name, ...(place.aliases ?? [])];
    const name = names.find((value) => value.toLowerCase().includes(term));
    if (!name) continue;
    const exact = name.toLowerCase().startsWith(term);
    matches.push({
      kind: place.kind,
      name: place.name,
      label: `${place.name}, ${place.district}`,
      provinceName: place.province,
      districtName: place.district,
      rank: (exact ? 0 : 1) + (place.kind === "landmark" ? 0 : 1),
    });
  }

  return matches
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map(({ rank, ...rest }) => {
      void rank;
      return rest;
    });
}
