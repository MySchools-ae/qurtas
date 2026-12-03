import type { Banknote } from "./qurtapedia";
import type { Country, Geography } from "./geography";

export type HomeNote = Pick<
  Banknote,
  | "id"
  | "q_id"
  | "slug"
  | "name_ar"
  | "name_en"
  | "denomination"
  | "unit_ar"
  | "unit_en"
  | "front_face"
  | "back_face"
  | "country_id"
  | "year_released"
  | "featured"
>;

// Temporary storefront presentation prices. The market module will own these later.
const SHOWCASE_PRICES_AED: Record<string, number> = {
  "ARE-1973-1-1a": 75,
};

export function notePriceAed(note: Pick<HomeNote, "q_id">): number | null {
  return SHOWCASE_PRICES_AED[note.q_id] ?? null;
}

export function continentNoteCount(
  continentId: number,
  notes: Pick<HomeNote, "country_id">[],
  links: Geography["links"],
): number {
  const countryIds = new Set(
    links.filter((link) => link.continent_id === continentId).map((link) => link.country_id),
  );
  return notes.filter((note) => countryIds.has(note.country_id)).length;
}

export function countriesForContinent(
  countries: Country[],
  links: Geography["links"],
  continentId: number | null,
): Country[] {
  if (!continentId) return countries;
  const ids = new Set(
    links.filter((link) => link.continent_id === continentId).map((link) => link.country_id),
  );
  return countries.filter((country) => ids.has(country.id));
}

export function noteDisplayName(
  note: Pick<HomeNote, "name_ar" | "name_en" | "denomination" | "unit_ar" | "unit_en">,
  pick: (ar: string | null | undefined, en: string | null | undefined) => string,
): string {
  return (
    pick(note.name_ar, note.name_en) || `${note.denomination} ${pick(note.unit_ar, note.unit_en)}`
  );
}
