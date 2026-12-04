import { describe, expect, it } from "vitest";
import {
  convertFromAed,
  currencyMark,
  formatMoney,
  parseStoredCurrency,
} from "@/lib/currency";
import { continentNoteCount, countriesForContinent } from "@/lib/home";
import type { Country, Geography } from "@/lib/geography";

const country = (id: number, name: string): Country => ({ id, name_ar: name }) as Country;
const link = (continent_id: number, country_id: number) =>
  ({ continent_id, country_id }) as Geography["links"][number];

describe("Homepage filtering", () => {
  it("narrows countries to the selected continent", () => {
    const countries = [country(1, "الإمارات"), country(2, "فرنسا")];
    expect(countriesForContinent(countries, [link(1, 1)], 1).map((item) => item.id)).toEqual([1]);
    expect(countriesForContinent(countries, [link(1, 1)], null)).toHaveLength(2);
  });

  it("counts published notes linked to each continent", () => {
    const notes = [{ country_id: 1 }, { country_id: 1 }, { country_id: 2 }];
    expect(continentNoteCount(1, notes, [link(1, 1)])).toBe(2);
  });
});

describe("Display currency", () => {
  it("keeps AED as the default and converts 100 AED to Saudi Riyals", () => {
    expect(parseStoredCurrency(null)).toBe("AED");
    expect(parseStoredCurrency("SAR")).toBe("SAR");
    expect(convertFromAed(100, "AED")).toBe(100);
    expect(convertFromAed(100, "SAR")).toBeCloseTo(97.933333, 5);
  });

  it("shows the currency icon when it exists and the currency code when it is empty", () => {
    expect(currencyMark({ AED: "https://cdn.example/ae.png" }, "AED")).toEqual({
      code: "AED",
      icon: "https://cdn.example/ae.png",
    });
    expect(currencyMark({ AED: "   " }, "AED")).toEqual({ code: "AED", icon: null });
    expect(currencyMark({}, "SAR")).toEqual({ code: "SAR", icon: null });
    expect(currencyMark({ SAR: null }, "SAR")).toEqual({ code: "SAR", icon: null });
  });

  it("writes prices with the currency code instead of the dirham abbreviation", () => {
    expect(formatMoney(150, "AED", "en")).toBe("150.00 AED");
    expect(formatMoney(150, "AED", "ar")).toContain("AED");
    expect(formatMoney(150, "SAR", "en")).toContain("SAR");
  });
});
