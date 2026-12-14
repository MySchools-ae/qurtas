import { describe, it, expect } from "vitest";
import {
  PAGE_SIZE,
  pageItems,
  visibleCountry,
  validCountryCode,
  sortSuggestion,
  currencyDisplay,
  countryMatchesPrefix,
  countryDisplayName,
  countryName,
  sortCountriesByDisplayName,
  countryFlagUrl,
  safeExternalUrl,
  countryWikipediaLink,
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
  it("lists countries by their search and sort name, alphabetically", () => {
    const uae = {
      id: 1,
      name_ar: "الإمارات العربية المتحدة",
      name_en: "United Arab Emirates",
      search_sort_name_ar: "إمارات العربية المتحدة - ال",
      search_sort_name_en: "United Arab Emirates",
    };
    const qatar = {
      id: 2,
      name_ar: "قطر",
      name_en: "Qatar",
      search_sort_name_ar: null,
      search_sort_name_en: null,
    };
    const bahrain = {
      id: 3,
      name_ar: "البحرين",
      name_en: "Bahrain",
      search_sort_name_ar: "بحرين - ال",
      search_sort_name_en: "Bahrain",
    };
    const saudi = {
      id: 4,
      name_ar: "السعودية",
      name_en: "Saudi Arabia",
      search_sort_name_ar: "سعودية - ال",
      search_sort_name_en: "Saudi Arabia",
    };
    const oman = {
      id: 5,
      name_ar: "عُمان",
      name_en: "Oman",
      search_sort_name_ar: null,
      search_sort_name_en: null,
    };
    const kuwait = {
      id: 6,
      name_ar: "الكويت",
      name_en: "Kuwait",
      search_sort_name_ar: "كويت - ال",
      search_sort_name_en: "Kuwait",
    };
    const gulf = [uae, qatar, bahrain, saudi, oman, kuwait];
    expect(countryDisplayName(uae, "ar")).toBe("إمارات العربية المتحدة - ال");
    expect(countryDisplayName(qatar, "ar")).toBe("قطر");
    expect(countryDisplayName(qatar, "en")).toBe("Qatar");
    expect(sortCountriesByDisplayName(gulf, "ar").map((c) => countryDisplayName(c, "ar"))).toEqual([
      "إمارات العربية المتحدة - ال",
      "بحرين - ال",
      "سعودية - ال",
      "عُمان",
      "قطر",
      "كويت - ال",
    ]);
    expect(sortCountriesByDisplayName(gulf, "en").map((c) => countryDisplayName(c, "en"))).toEqual([
      "Bahrain",
      "Kuwait",
      "Oman",
      "Qatar",
      "Saudi Arabia",
      "United Arab Emirates",
    ]);
  });
  it("shows a country by its own name in cards, not by its search and sort name", () => {
    const uae = {
      name_ar: "الإمارات العربية المتحدة",
      name_en: "United Arab Emirates",
      search_sort_name_ar: "إمارات العربية المتحدة - ال",
      search_sort_name_en: "United Arab Emirates",
    };
    expect(countryName(uae, "ar")).toBe("الإمارات العربية المتحدة");
    expect(countryName(uae, "en")).toBe("United Arab Emirates");
    expect(countryName({ name_ar: "", name_en: "Qatar" }, "ar")).toBe("Qatar");
    expect(countryName({ name_ar: "قطر", name_en: "" }, "en")).toBe("قطر");
  });
  it("finds a country through its search and sort name", () => {
    const uae = {
      name_ar: "الإمارات العربية المتحدة",
      name_en: "United Arab Emirates",
      search_sort_name_ar: "إمارات العربية المتحدة - ال",
      search_sort_name_en: "United Arab Emirates",
    };
    expect(countryMatchesPrefix(uae, "إما")).toBe(true);
    expect(countryMatchesPrefix(uae, "United")).toBe(true);
    expect(countryMatchesPrefix(uae, "إمارات العربية")).toBe(true);
    expect(countryMatchesPrefix(uae, "الإم")).toBe(true);
    expect(countryMatchesPrefix(uae, "الإمارة")).toBe(false);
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
  it("accepts country codes from 2 to 8 uppercase English letters and rejects invalid ones", () => {
    expect(validCountryCode("ARE")).toBe(true);
    expect(validCountryCode("AE")).toBe(true);
    expect(validCountryCode("QATDU")).toBe(true);
    expect(validCountryCode("ABCDEFGH")).toBe(true);
    expect(validCountryCode("A")).toBe(false);
    expect(validCountryCode("ABCDEFGHI")).toBe(false);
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
  it("prefers animated flag and falls back to static flag image", () => {
    expect(
      countryFlagUrl({
        animated_flag: "https://example.org/uae.gif",
        flag_image: "https://example.org/uae.png",
      }),
    ).toBe("https://example.org/uae.gif");
    expect(
      countryFlagUrl({ animated_flag: "  ", flag_image: "https://example.org/uae.png" }),
    ).toBe("https://example.org/uae.png");
    expect(countryFlagUrl({ animated_flag: null, flag_image: null })).toBe(null);
  });
  it("accepts only http/https external country URLs", () => {
    expect(safeExternalUrl("https://u.ae/en")).toBe("https://u.ae/en");
    expect(safeExternalUrl("javascript:alert(1)")).toBe(null);
    expect(safeExternalUrl("")).toBe(null);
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

describe("country Wikipedia link", () => {
  const base = {
    name_ar: "الإمارات العربية المتحدة",
    name_en: "United Arab Emirates",
    about_ar: "https://ar.wikipedia.org/wiki/UAE",
    about_en: "https://en.wikipedia.org/wiki/United_Arab_Emirates",
  };
  it("labels the link with the word Wikipedia followed by the country name", () => {
    expect(countryWikipediaLink(base, "ar")).toEqual({
      label: "ويكيبيديا الإمارات العربية المتحدة",
      url: "https://ar.wikipedia.org/wiki/UAE",
    });
    expect(countryWikipediaLink(base, "en")).toEqual({
      label: "Wikipedia United Arab Emirates",
      url: "https://en.wikipedia.org/wiki/United_Arab_Emirates",
    });
  });
  it("shows no link when the admin entered no valid URL", () => {
    expect(countryWikipediaLink({ ...base, about_ar: "قطر", about_en: "" }, "ar")).toBe(null);
  });
});
