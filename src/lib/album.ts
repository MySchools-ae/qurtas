/** «ألبوم عملاتي»: only the member–banknote link, quantity and personal remarks are stored; banknote details always come live from the encyclopedia. */
export const ALBUM_CONDITIONS = ["", "uncirculated", "circulated"] as const;
export type AlbumCondition = (typeof ALBUM_CONDITIONS)[number];
export const ALBUM_CONDITION_LABELS: Record<AlbumCondition, { ar: string; en: string }> = {
  "": { ar: "غير محددة", en: "Not set" },
  uncirculated: { ar: "غير متداولة", en: "Uncirculated" },
  circulated: { ar: "مستعملة", en: "Circulated" },
};
export const ALBUM_NOTE_MAX = 200;
export const ALBUM_QUANTITY_MAX = 9999;
export const ALBUM_PAGE_SIZE = 25;

export const ALBUM_NOTE_COLUMNS =
  "id,q_id,pick_id,country_id,name_ar,name_en,denomination,unit_ar,unit_en,year_released,date_released,date_released_text,material_ar,material_en,dimensions,printer,printer_en,issue_type,signatures_ar,signatures_en,front_info_ar,front_info_en,back_info_ar,back_info_en,watermark_ar,watermark_en,front_face,back_face,slug";

export type AlbumNote = {
  id: number;
  q_id: string;
  pick_id: string;
  country_id: number;
  name_ar: string | null;
  name_en: string | null;
  denomination: string;
  unit_ar: string | null;
  unit_en: string | null;
  year_released: number;
  date_released: string | null;
  date_released_text: string | null;
  material_ar: string | null;
  material_en: string | null;
  dimensions: string | null;
  printer: string | null;
  printer_en: string | null;
  issue_type: string | null;
  signatures_ar: string | null;
  signatures_en: string | null;
  front_info_ar: string | null;
  front_info_en: string | null;
  back_info_ar: string | null;
  back_info_en: string | null;
  watermark_ar: string | null;
  watermark_en: string | null;
  front_face: string | null;
  back_face: string | null;
  slug: string;
};
export type AlbumEntry = {
  note_id: number;
  quantity: number;
  condition: AlbumCondition;
  note: string;
  created_at: string;
  banknote: AlbumNote;
};

export function albumCondition(value: unknown): AlbumCondition {
  return ALBUM_CONDITIONS.find((c) => c === value) ?? "";
}

/** The three headline figures: different banknotes, total pieces and countries. */
export function albumStats(entries: readonly Pick<AlbumEntry, "quantity" | "banknote">[]) {
  return {
    notes: entries.length,
    pieces: entries.reduce((sum, e) => sum + e.quantity, 0),
    countries: new Set(entries.map((e) => e.banknote.country_id)).size,
  };
}

const codeCollator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
/** Country name A→Z (أ→ي) in the displayed language, then year and catalogue code. */
export function sortAlbum<T extends Pick<AlbumEntry, "banknote">>(
  entries: readonly T[],
  countryNameOf: (countryId: number) => string,
  lang: "ar" | "en",
): T[] {
  const names = new Intl.Collator(lang, { sensitivity: "base" });
  return [...entries].sort(
    (a, b) =>
      names.compare(countryNameOf(a.banknote.country_id), countryNameOf(b.banknote.country_id)) ||
      a.banknote.year_released - b.banknote.year_released ||
      codeCollator.compare(a.banknote.q_id, b.banknote.q_id),
  );
}

/** A lighter copy of a stored banknote image, so tables and printed albums stay small. */
export function albumImage(url: string | null | undefined, width: number): string {
  if (!url) return "";
  const marker = "/storage/v1/object/public/";
  const at = url.indexOf(marker);
  if (at < 0 || url.includes("?")) return url;
  return `${url.slice(0, at)}/storage/v1/render/image/public/${url.slice(at + marker.length)}?width=${Math.round(width)}&quality=75&resize=contain`;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
