import { describe, it, expect } from "vitest";
import {
  PAGE_SIZE,
  pageItems,
  visibleCountry,
  validCountryCode,
  sortSuggestion,
  currencyDisplay,
  countryMatchesPrefix,
} from "@/lib/geography";
import { langDir, localizedValue, parseStoredLang } from "@/lib/i18n";
describe("Qurtas geography rules", () => {
  const searchCountries = [
    { name_ar: "قطر", name_en: "Qatar" },
    { name_ar: "كندا", name_en: "Canada" },
    { name_ar: "الكاميرون", name_en: "Cameroon" },
    { name_ar: "الأرجنتين", name_en: "Argentina" },
  ];
  it("narrows country results with each typed prefix, not substring matches", () => {
    const matches = (prefix: string) =>
      searchCountries.filter((c) => countryMatchesPrefix(c, prefix)).map((c) => c.name_en);
    expect(matches("C")).toEqual(["Canada", "Cameroon"]);
    expect(matches("Ca")).toEqual(["Canada", "Cameroon"]);
    expect(matches("Can")).toEqual(["Canada"]);
    expect(matches("an")).toEqual([]);
    expect(matches("zzz")).toEqual([]);
    expect(matches("")).toHaveLength(4);
  });
  it("finds Arabic country names using English prefixes regardless of case", () => {
    expect(
      searchCountries.filter((c) => countryMatchesPrefix(c, " qa ")).map((c) => c.name_ar),
    ).toEqual(["قطر"]);
  });
  it("finds English country names using progressive Arabic prefixes", () => {
    expect(
      searchCountries.filter((c) => countryMatchesPrefix(c, "ال")).map((c) => c.name_en),
    ).toEqual(["Cameroon", "Argentina"]);
    expect(
      searchCountries.filter((c) => countryMatchesPrefix(c, "الك")).map((c) => c.name_en),
    ).toEqual(["Cameroon"]);
  });
  it("shows 25 records per page", () => {
    const list = Array.from({ length: 51 }, (_, i) => i + 1);
    expect(PAGE_SIZE).toBe(25);
    expect(pageItems(list, 1)).toEqual(list.slice(0, 25));
    expect(pageItems(list, 2)).toEqual(list.slice(25, 50));
    expect(pageItems(list, 3)).toEqual([51]);
  });
  it("hides a country when show is disabled", () => {
    expect(visibleCountry({ show_in_user_view: false, status: 1, deleted_at: null })).toBe(false);
    expect(visibleCountry({ show_in_user_view: true, status: 1, deleted_at: null })).toBe(true);
  });
  it("never shows archived countries", () => {
    expect(visibleCountry({ show_in_user_view: true, status: 1, deleted_at: "2026-11-30" })).toBe(
      false,
    );
  });
  it("accepts ARE and rejects codes other than three letters", () => {
    expect(validCountryCode("ARE")).toBe(true);
    expect(validCountryCode("AE")).toBe(false);
    expect(validCountryCode("AREA")).toBe(false);
    expect(validCountryCode("123")).toBe(false);
  });
  it("suggests an Arabic alphabetical name", () => {
    expect(sortSuggestion("الإمارات العربية المتحدة", "ar")).toBe("إمارات العربية المتحدة - ال");
    expect(sortSuggestion("قطر", "ar")).toBe("قطر");
  });
  it("uses AED when currency icon is absent", () => {
    expect(currencyDisplay({ currency_icon: null, currency_code: "AED" })).toBe("AED");
    expect(currencyDisplay({ currency_icon: "icon.png", currency_code: "AED" })).toBe("icon.png");
  });
  it("maps language to direction and falls back cleanly for localized labels", () => {
    expect(langDir("ar")).toBe("rtl");
    expect(langDir("en")).toBe("ltr");
    expect(parseStoredLang("en")).toBe("en");
    expect(parseStoredLang("fr")).toBe("ar");
    expect(localizedValue("en", "آسيا", "Asia")).toBe("Asia");
    expect(localizedValue("en", "آسيا", "")).toBe("آسيا");
    expect(localizedValue("ar", "آسيا", "Asia")).toBe("آسيا");
  });
});
