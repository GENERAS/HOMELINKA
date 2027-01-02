import assert from "node:assert/strict";
import test from "node:test";

import { searchTerms, scoreSearchRelevance } from "../src/lib/search-relevance";

const base = {
  title: "Bright room in Remera",
  neighborhood: "Remera",
  commonArea: null,
  landmark: "Near KCC",
  popularArea: "Remera",
  sectorName: "Remera",
  cellName: "Rukiri",
  villageName: null,
  districtName: "Gasabo",
  publicDescription: "Quiet room with water and electricity.",
};

test("searchTerms normalizes punctuation and limits terms", () => {
  assert.deepEqual(searchTerms("KCC, Remera!   Kigali"), ["kcc", "remera", "kigali"]);
  assert.deepEqual(searchTerms("a ' ; --"), []);
});

test("title matches outrank description-only matches", () => {
  const titleMatch = scoreSearchRelevance(base, "Remera");
  const descriptionMatch = scoreSearchRelevance(
    { ...base, title: "Bright room", neighborhood: "Kimironko", landmark: null, popularArea: null, sectorName: "Kimironko", publicDescription: "Close to Remera." },
    "Remera",
  );
  assert.ok(titleMatch > descriptionMatch, `${titleMatch} should exceed ${descriptionMatch}`);
});

test("landmark matches outrank description-only matches", () => {
  const landmarkMatch = scoreSearchRelevance(base, "KCC");
  const descriptionMatch = scoreSearchRelevance(
    { ...base, landmark: null, publicDescription: "Ten minutes from KCC." },
    "KCC",
  );
  assert.ok(landmarkMatch > descriptionMatch);
});

test("matching all terms beats matching only one term", () => {
  const both = scoreSearchRelevance(base, "Remera KCC");
  const one = scoreSearchRelevance({ ...base, landmark: null }, "Remera KCC");
  assert.ok(both > one);
});

test("case-insensitive exact phrase gets a bonus", () => {
  const exact = scoreSearchRelevance(base, "bright room in remera");
  const partial = scoreSearchRelevance(base, "garden");
  assert.equal(partial, 0);
  assert.ok(exact > 0);
});

test("empty query scores neutral", () => {
  assert.equal(scoreSearchRelevance(base, "   "), 0);
});
