import { describe, expect, it } from "vitest";
import { findCountryBySearch, primaryContinentId, countrySearchNames } from "@/lib/geography";
import { matchesNoteFilters } from "@/lib/qurtapedia";
import { matchesAdminSouqSearch } from "@/lib/souq";
import { resolveTheme } from "@/lib/theme";

const continents = [
  { id: 1, show_as_continent: true, sort: 1 }, // Asia
  { id: 8, show_as_continent: false, sort: 8 }, // GCC
  { id: 9, show_as_continent: false, sort: 9 }, // Arab countries
];
const bahrain = { id: 20, name_ar: "البحرين", name_en: "Bahrain" };
const libya = { id: 21, name_ar: "ليبيا", name_en: "Libya" };
const belgium = { id: 22, name_ar: "بلجيكا", name_en: "Belgium" };
const countries = [bahrain, libya, belgium];

describe("continent shown for a country", () => {
  it("prefers the continent over groups: Bahrain shows Asia, not the GCC", () => {
    const links = [
      { country_id: 20, continent_id: 8 },
      { country_id: 20, continent_id: 9 },
      { country_id: 20, continent_id: 1 },
    ];
    expect(primaryContinentId(20, continents, links)).toBe(1);
  });
  it("shows a group when the country is in no continent", () => {
    const links = [
      { country_id: 21, continent_id: 9 },
      { country_id: 21, continent_id: 8 },
    ];
    expect(primaryContinentId(21, continents, links)).toBe(8);
    expect(primaryContinentId(99, continents, links)).toBeNull();
  });
});

describe("country search in Arabic or English", () => {
  it("finds Bahrain by its Arabic name with or without the article, and in English", () => {
    expect(findCountryBySearch(countries, "بحرين")?.id).toBe(20);
    expect(findCountryBySearch(countries, "البحرين")?.id).toBe(20);
    expect(findCountryBySearch(countries, "bahr")?.id).toBe(20);
  });
  it("selects nothing while the text still fits several countries or none", () => {
    expect(findCountryBySearch(countries, "b")).toBeNull();
    expect(findCountryBySearch(countries, "be")?.id).toBe(22);
    expect(findCountryBySearch(countries, "ب")).toBeNull();
    expect(findCountryBySearch(countries, "1973")).toBeNull();
  });
  it("matches encyclopedia notes by their country's name", () => {
    const note = {
      q_id: "BHR-1973-1",
      name_ar: "دينار",
      name_en: "Dinar",
      pick_id: "7",
      tags: "",
      denomination: "1",
      year_released: 1973,
    };
    const filters = { search: "بحرين", denomination: "", yearFrom: "", yearTo: "" };
    expect(matchesNoteFilters(note, filters, countrySearchNames(bahrain))).toBe(true);
    expect(matchesNoteFilters(note, { ...filters, search: "Bahrain" }, countrySearchNames(bahrain))).toBe(true);
    expect(matchesNoteFilters(note, filters, countrySearchNames(libya))).toBe(false);
  });
  it("matches admin market items by country name, code or serial", () => {
    const item = { order_code: "LBY-0001", serial: "701529" };
    const note = { q_id: "LBY-1971-1", pick_id: "35" };
    expect(matchesAdminSouqSearch(item, note, countrySearchNames(libya), "ليبيا")).toBe(true);
    expect(matchesAdminSouqSearch(item, note, countrySearchNames(libya), "libya")).toBe(true);
    expect(matchesAdminSouqSearch(item, note, countrySearchNames(libya), "7015")).toBe(true);
    expect(matchesAdminSouqSearch(item, note, countrySearchNames(libya), "Bahrain")).toBe(false);
  });
});

describe("day and night mode", () => {
  it("keeps the saved choice and follows the device on a first visit", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });
});
