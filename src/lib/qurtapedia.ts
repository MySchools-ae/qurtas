import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
import { formatIsoToDmy, isIssueYearCopy, isValidIsoDate, isYearOnly, parseDmyToIso } from "./date";
import { sortHeadlinesByName, type SouqHeadline } from "./souq";
import { normalizeSearchText } from "./site-search";
export type Banknote = Tables<"qurtapedias">;
export type NoteImage = { url: string; thumbnail: string; label_ar: string; label_en: string };
export const DEFAULT_MATERIAL_AR = "ورقية";
export const DEFAULT_MATERIAL_EN = "Paper";
export const DEFAULT_ISSUE_TYPE = "Circulating";
export const ISSUE_TYPE_OPTIONS = [
  { value: "Circulating", ar: "إصدار للتداول", en: "Circulating" },
  { value: "Commemorative", ar: "تذكاري", en: "Commemorative" },
  { value: "Specimen", ar: "نموذج", en: "Specimen" },
  { value: "Proof", ar: "تجريبي", en: "Proof" },
] as const;
export function issueTypeLabel(
  value: string | null | undefined,
  isAr: boolean,
  headlines: readonly Pick<SouqHeadline, "name_ar" | "name_en">[] = [],
): string {
  if (!value) return "";
  // Resolve the same managed bilingual labels used by the form, without rewriting stored text.
  if (headlines.length) {
    return issueTypeOptions(headlines, value, isAr ? "ar" : "en")
      .find((option) => option.value === value)?.label || value;
  }
  const found = ISSUE_TYPE_OPTIONS.find((item) => item.value === value);
  return found ? (isAr ? found.ar : found.en) : value;
}
/** Use managed headlines while preserving the stored text of existing banknotes. */
export function issueTypeOptions(
  headlines: readonly Pick<SouqHeadline, "name_ar" | "name_en">[],
  current: string,
  lang: "ar" | "en",
) {
  const normalized = (value: string) => value.trim().toLocaleLowerCase();
  const options = sortHeadlinesByName(headlines, lang).map((headline) => {
    const names = [headline.name_ar, headline.name_en].filter(Boolean).map(normalized);
    const legacy = ISSUE_TYPE_OPTIONS.find((item) =>
      [item.value, item.ar, item.en, ...(item.value === "Circulating" ? ["للتداول", "اصدار للتداول"] : [])]
        .some((name) => names.includes(normalized(name))),
    );
    const matchesCurrent = current && (names.includes(normalized(current)) || legacy?.value === current);
    return {
      value: matchesCurrent ? current : legacy?.value || headline.name_en || headline.name_ar,
      label: lang === "ar" ? headline.name_ar || headline.name_en : headline.name_en || headline.name_ar,
    };
  }).filter((option) => option.value);
  if (current && !options.some((option) => option.value === current)) {
    options.push({ value: current, label: issueTypeLabel(current, lang === "ar") });
  }
  return options.filter((option, index) => options.findIndex((other) => other.value === option.value) === index);
}
export function buildQId(code: string, year: string, value: string, pick: string) {
  return [code.trim().toUpperCase(), year.trim(), value.trim(), pick.trim()].join("-");
}
export function banknoteName(denomination: string, unit: string): string {
  return [denomination.trim(), unit.trim()].filter(Boolean).join(" ");
}
/** Refresh automatic names without overwriting an administrator's custom name. */
export function updateNoteFormField(values: Record<string, string>, key: string, value: string) {
  const next = { ...values, [key]: value };
  for (const lang of ["ar", "en"] as const) {
    const unitKey = `unit_${lang}`;
    const nameKey = `name_${lang}`;
    if (key !== "denomination" && key !== unitKey) continue;
    const currentName = values[nameKey] || "";
    const previousAutomatic = banknoteName(values["denomination"] || "", values[unitKey] || "");
    if (!currentName.trim() || currentName === previousAutomatic) {
      next[nameKey] = banknoteName(next["denomination"] || "", next[unitKey] || "");
    }
  }
  return next;
}
const pickCollator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
export function comparePickId(a: string, b: string): number {
  return pickCollator.compare(a.trim(), b.trim());
}
/** Standard Q-IDs sort by country, numeric year/value, then natural Pick ID. */
export function compareQId(a: string, b: string): number {
  const parse = (value: string) => /^([A-Za-z]{2,8})-(\d{4})-(\d+(?:\.\d+)?)-(.*)$/.exec(value.trim());
  const left = parse(a), right = parse(b);
  if (!left || !right) return comparePickId(a, b);
  return comparePickId(left[1] || "", right[1] || "") ||
    Number(left[2]) - Number(right[2]) ||
    Number(left[3]) - Number(right[3]) ||
    comparePickId(left[4] || "", right[4] || "");
}
export const NOTE_ADMIN_SORTS = ["q_id", "country", "denomination", "pick_id", "year_released", "published"] as const;
export type NoteAdminSort = typeof NOTE_ADMIN_SORTS[number];
export function noteAdminSort(value: unknown): NoteAdminSort {
  return NOTE_ADMIN_SORTS.find((key) => key === value) || "q_id";
}
export function compareAdminNotes(a: Banknote, b: Banknote, sort: NoteAdminSort, countryName: (note: Banknote) => string): number {
  let result = 0;
  switch (sort) {
    case "q_id": result = compareQId(a.q_id, b.q_id); break;
    case "country": result = comparePickId(countryName(a), countryName(b)); break;
    case "denomination": {
      const left = Number(a.denomination), right = Number(b.denomination);
      result = a.denomination.trim() && b.denomination.trim() && Number.isFinite(left) && Number.isFinite(right)
        ? left - right : comparePickId(a.denomination, b.denomination);
      break;
    }
    case "pick_id": result = comparePickId(a.pick_id, b.pick_id); break;
    case "year_released": result = a.year_released - b.year_released; break;
    case "published": result = Number(a.published) - Number(b.published); break;
  }
  return result || compareQId(a.q_id, b.q_id) || a.id - b.id;
}
export function sortNotesByPickId<
  T extends { pick_id: string; year_released: number; q_id: string },
>(notes: T[]): T[] {
  return [...notes].sort(
    (a, b) =>
      comparePickId(a.pick_id, b.pick_id) ||
      a.year_released - b.year_released ||
      pickCollator.compare(a.q_id, b.q_id),
  );
}
export function noteImages(value: unknown): NoteImage[] {
  return (
    z
      .array(
        z.object({
          url: z.string(),
          thumbnail: z.string().default(""),
          label_ar: z.string().default(""),
          label_en: z.string().default(""),
        }),
      )
      .safeParse(value).data ?? []
  );
}
export function videoEmbed(provider: string, url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    if (
      provider === "YouTube" &&
      ["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(u.hostname)
    ) {
      const id =
        u.hostname === "youtu.be"
          ? u.pathname.slice(1)
          : u.searchParams.get("v") || u.pathname.split("/").at(-1);
      return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (
      provider === "Vimeo" &&
      ["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(u.hostname)
    ) {
      const id = u.pathname.split("/").at(-1);
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}
const optionalText = z.string().max(50000).nullable().default(null);
const mediaUrl = z.string().url().startsWith("https://").or(z.literal("")).nullable().default(null);
export const noteSchema = z
  .object({
    id: z.number().int().positive().optional(),
    q_id: z.string().trim().min(1).max(255),
    pick_id: z.string().trim().min(1).max(100),
    country_id: z.number().int().positive(),
    country_code: z.string().regex(/^[A-Z]{2,8}$/),
    year_released: z.number().int().min(1000).max(9999),
    denomination: z.string().trim().min(1).max(100),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .regex(/^[\p{L}\p{N}_-]+$/u),
    name_ar: optionalText,
    name_en: optionalText,
    unit_ar: optionalText,
    unit_en: optionalText,
    date_released: z
      .string()
      .refine(isValidIsoDate, "تاريخ الإصدار غير صالح / Invalid issue date")
      .nullable()
      .default(null),
    date_released_text: z.string().trim().max(20).nullable().default(null),
    material_ar: optionalText,
    material_en: optionalText,
    dimensions: optionalText,
    printer: optionalText,
    printer_en: optionalText,
    issue_type: optionalText,
    signatures_ar: optionalText,
    signatures_en: optionalText,
    front_info_ar: optionalText,
    front_info_en: optionalText,
    back_info_ar: optionalText,
    back_info_en: optionalText,
    watermark_ar: optionalText,
    watermark_en: optionalText,
    description_ar: optionalText,
    description_en: optionalText,
    front_face: mediaUrl,
    back_face: mediaUrl,
    additional_images: z.array(
      z.object({
        url: z.string().url().startsWith("https://"),
        thumbnail: z.string().url().startsWith("https://").or(z.literal("")),
        label_ar: z.string().max(200),
        label_en: z.string().max(200),
      }),
    ),
    video_provider: z.enum(["", "YouTube", "Vimeo"]).nullable().default(null),
    video_link: mediaUrl,
    pdf_specification: mediaUrl,
    tags: z.string().max(500),
    meta_title: optionalText,
    meta_description: optionalText,
    meta_img: mediaUrl,
    published: z.boolean(),
    featured: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.video_link && !videoEmbed(v.video_provider || "", v.video_link))
      ctx.addIssue({
        code: "custom",
        path: ["video_link"],
        message: "رابط الفيديو غير صالح / Invalid video link",
      });
    if (
      !v.date_released &&
      v.date_released_text &&
      !isYearOnly(v.date_released_text) &&
      !parseDmyToIso(v.date_released_text)
    )
      ctx.addIssue({
        code: "custom",
        path: ["date_released_text"],
        message: "تاريخ الإصدار يجب أن يكون بصيغة dd/mm/yyyy / Issue date must be dd/mm/yyyy",
      });
  })
  .transform((v) => {
    if (v.date_released) {
      return { ...v, date_released_text: formatIsoToDmy(v.date_released) };
    }
    if (v.date_released_text && !isIssueYearCopy(v.date_released_text, v.year_released)) {
      const iso = parseDmyToIso(v.date_released_text);
      if (iso) return { ...v, date_released: iso, date_released_text: formatIsoToDmy(iso) };
      return { ...v, date_released: null, date_released_text: v.date_released_text };
    }
    return { ...v, date_released: null, date_released_text: "" };
  });
export type NoteInput = z.infer<typeof noteSchema>;

export type NoteFilters = {
  search: string;
  denomination: string;
  yearFrom: string;
  yearTo: string;
};
export const emptyNoteFilters: NoteFilters = {
  search: "",
  denomination: "",
  yearFrom: "",
  yearTo: "",
};
function sameDenomination(value: string, wanted: string) {
  const a = value.trim(),
    b = wanted.trim();
  const na = Number(a),
    nb = Number(b);
  if (a && b && Number.isFinite(na) && Number.isFinite(nb)) return na === nb;
  return a.toLowerCase() === b.toLowerCase();
}
/**
 * Encyclopedia list filters. A lone "from" year matches that exact year;
 * "from" with "to" is an inclusive range. The text search also matches the
 * country's Arabic and English names when they are passed.
 */
export function matchesNoteFilters(
  note: Pick<
    Banknote,
    "q_id" | "name_ar" | "name_en" | "pick_id" | "tags" | "denomination" | "year_released"
  >,
  filters: NoteFilters,
  countryNames: readonly string[] = [],
): boolean {
  const text = normalizeSearchText(filters.search);
  const from = filters.yearFrom.trim() ? Number(filters.yearFrom) : null;
  const to = filters.yearTo.trim() ? Number(filters.yearTo) : null;
  const yearOk =
    from !== null && to !== null
      ? note.year_released >= from && note.year_released <= to
      : from !== null
        ? note.year_released === from
        : to !== null
          ? note.year_released <= to
          : true;
  return (
    yearOk &&
    (!filters.denomination.trim() ||
      sameDenomination(String(note.denomination ?? ""), filters.denomination)) &&
    (!text ||
      [note.q_id, note.name_ar, note.name_en, note.pick_id, note.tags, ...countryNames].some(
        (value) => value && normalizeSearchText(value).includes(text),
      ))
  );
}
