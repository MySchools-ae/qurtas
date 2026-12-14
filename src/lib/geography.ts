import type { Tables } from "@/integrations/supabase/types";
export type Continent = Tables<"continents">;
export type Country = Tables<"countries">;
export type CountrySearchName = Pick<Country, "name_ar" | "name_en"> &
  Partial<Pick<Country, "search_sort_name_ar" | "search_sort_name_en">>;
function firstFilled(...values: (string | null | undefined)[]) {
  for (const value of values) {
    const text = value?.trim();
    if (text) return text;
  }
  return "";
}
export function countryMatchesPrefix(country: CountrySearchName, search: string) {
  const prefix = search.trim().normalize("NFKC").toLowerCase();
  return [
    country.search_sort_name_ar,
    country.search_sort_name_en,
    country.name_ar,
    country.name_en,
  ].some((name) => name?.trim().normalize("NFKC").toLowerCase().startsWith(prefix));
}
export function countryDisplayName(country: CountrySearchName, language: "ar" | "en") {
  return language === "ar"
    ? firstFilled(
        country.search_sort_name_ar,
        country.name_ar,
        country.search_sort_name_en,
        country.name_en,
      )
    : firstFilled(
        country.search_sort_name_en,
        country.name_en,
        country.search_sort_name_ar,
        country.name_ar,
      );
}
export function countryName(country: CountrySearchName, language: "ar" | "en") {
  return language === "ar"
    ? firstFilled(country.name_ar, country.name_en)
    : firstFilled(country.name_en, country.name_ar);
}
export function sortCountriesByDisplayName<T extends CountrySearchName>(
  countries: T[],
  language: "ar" | "en",
) {
  const collator = new Intl.Collator(language === "ar" ? "ar" : "en", {
    sensitivity: "base",
    numeric: true,
  });
  return [...countries].sort((a, b) =>
    collator.compare(countryDisplayName(a, language), countryDisplayName(b, language)),
  );
}
export type Geography = {
  continents: Continent[];
  countries: Country[];
  links: Tables<"continent_countries">[];
};
export const PAGE_SIZE = 25;
export function pageItems<T>(items: T[], page: number) {
  return items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}
export function visibleCountry(
  country: Pick<Country, "show_in_user_view" | "status" | "deleted_at">,
) {
  return country.show_in_user_view && country.status === 1 && country.deleted_at === null;
}
export function sortSuggestion(name: string, language: "ar" | "en") {
  if (language === "ar" && name.startsWith("ال")) return `${name.slice(2)} - ال`;
  if (language === "en" && /^the /i.test(name)) return `${name.slice(4)} - The`;
  return name;
}
export const COUNTRY_CODE_MAX_LENGTH = 8;
export function validCountryCode(code: string) {
  return /^[A-Z]{2,8}$/.test(code);
}
export function currencyDisplay(country: Pick<Country, "currency_icon" | "currency_code">) {
  return country.currency_icon || country.currency_code || "—";
}
export function countryFlagUrl(
  country: Pick<Country, "animated_flag" | "flag_image">,
): string | null {
  return country.animated_flag?.trim() || country.flag_image?.trim() || null;
}
export function safeExternalUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function wikipediaLabel(name: string | null | undefined, lang: "ar" | "en"): string {
  const prefix = lang === "ar" ? "ويكيبيديا" : "Wikipedia";
  const trimmed = name?.trim();
  return trimmed ? `${prefix} ${trimmed}` : prefix;
}
export function countryWikipediaLink(
  country: Pick<Country, "name_ar" | "name_en" | "about_ar" | "about_en">,
  lang: "ar" | "en",
): { label: string; url: string } | null {
  const own = lang === "ar" ? country.about_ar : country.about_en;
  const other = lang === "ar" ? country.about_en : country.about_ar;
  const url = safeExternalUrl(own) ?? safeExternalUrl(other);
  if (!url) return null;
  const name = lang === "ar" ? country.name_ar || country.name_en : country.name_en || country.name_ar;
  return { label: wikipediaLabel(name, lang), url };
}
