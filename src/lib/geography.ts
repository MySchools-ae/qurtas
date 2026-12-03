import type { Tables } from "@/integrations/supabase/types";
export type Continent = Tables<"continents">;
export type Country = Tables<"countries">;
export function countryMatchesPrefix(
  country: Pick<Country, "name_ar" | "name_en">,
  search: string,
) {
  const prefix = search.trim().normalize("NFKC").toLowerCase();
  return [country.name_ar, country.name_en].some((name) =>
    name?.trim().normalize("NFKC").toLowerCase().startsWith(prefix),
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
export function validCountryCode(code: string) {
  return /^[A-Z]{3}$/.test(code);
}
export function currencyDisplay(country: Pick<Country, "currency_icon" | "currency_code">) {
  return country.currency_icon || country.currency_code || "—";
}
