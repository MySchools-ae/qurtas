import { describe, it, expect } from "vitest";
import { findSearchMatch, highlightParts, normalizeSearchText, splitKeywords } from "@/lib/site-search";

describe("site search", () => {
  it("splits keywords on Arabic and Latin commas without duplicates", () =>
    expect(splitKeywords("صقر، مبنى , شارقة\nUnited Arab Emirates, صقر")).toEqual([
      "صقر",
      "مبنى",
      "شارقة",
      "United Arab Emirates",
    ]));
  it("ignores case, diacritics and hamza or taa marbuta spelling", () => {
    expect(normalizeSearchText("  الإِمَارَات  ")).toBe("الامارات");
    expect(normalizeSearchText("قلعة")).toBe(normalizeSearchText("قلعه"));
    expect(normalizeSearchText("United  ARAB")).toBe("united arab");
  });
  it("finds a record through its search keywords", () =>
    expect(findSearchMatch("صقر", "مبنى، صقر، شارقة", ["درهم واحد"])).toEqual({
      text: "صقر",
      source: "keyword",
    }));
  it("matches English keywords typed in any case", () =>
    expect(findSearchMatch("arab", "صقر, United Arab Emirates")).toEqual({
      text: "United Arab Emirates",
      source: "keyword",
    }));
  it("falls back to the record details only when no keyword matches", () =>
    expect(findSearchMatch("درهم", "صقر، مبنى", ["ARE-1973-1-1a", "درهم واحد"])).toEqual({
      text: "درهم واحد",
      source: "detail",
    }));
  it("returns nothing for an empty query or an absent word", () => {
    expect(findSearchMatch("  ", "صقر", ["درهم"])).toBeNull();
    expect(findSearchMatch("سفينة", "صقر، مبنى", ["درهم واحد"])).toBeNull();
  });
  it("marks the matched part inside the original text", () =>
    expect(highlightParts("United Arab Emirates", "ARAB")).toEqual([
      { text: "United ", hit: false },
      { text: "Arab", hit: true },
      { text: " Emirates", hit: false },
    ]));
  it("highlights Arabic text written with diacritics", () =>
    expect(highlightParts("الإِمارات", "امارات")).toEqual([
      { text: "ال", hit: false },
      { text: "إِمارات", hit: true },
    ]));
});
