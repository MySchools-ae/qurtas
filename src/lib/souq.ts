import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
import { isValidIsoDate } from "./date";
import { normalizeSearchText } from "./site-search";
export type SouqItem = Tables<"souq_items">;
export type SouqHeadline = Tables<"souq_headlines">;
export type SouqGrade = Tables<"souq_grades">;
export type SouqCondition = Tables<"souq_conditions">;
export const SERIAL_COLORS = ["default", "red", "blue", "green", "gold"] as const;
const media = z.string().url().startsWith("https://").or(z.literal(""));
const date = z
  .string()
  .refine((v) => !v || isValidIsoDate(v))
  .nullable();
export const souqSchema = z
  .object({
    id: z.number().int().positive().optional(),
    qurtapedia_id: z.number().int().positive(),
    order_code: z.string().trim().min(1).max(100),
    headline_id: z.number().int().positive().nullable(),
    grade_id: z.number().int().positive().nullable(),
    condition_ids: z.array(z.number().int().positive()).max(30),
    prefix: z.string().trim().max(100).optional(),
    serial: z.string().max(100),
    serial_color: z.enum(SERIAL_COLORS).or(z.string().regex(/^#[0-9a-fA-F]{6}$/)),
    front_face: media,
    back_face: media,
    additional_images: z
      .array(
        z.object({
          url: media,
          thumbnail: media,
          label_ar: z.string().max(200),
          label_en: z.string().max(200),
        }),
      )
      .max(30),
    description_ar: z.string().max(10000),
    description_en: z.string().max(10000),
    unit_price: z.number().min(0).max(9999999999),
    purchase_price: z.number().min(0).nullable(),
    purchase_date: date,
    buyer_member_id: z.string().trim().max(50),
    discount: z.number().min(0),
    discount_type: z.enum(["percent", "amount"]),
    discount_start: date,
    discount_end: date,
    stock: z.number().int().min(0).max(100000),
    sold: z.boolean(),
    published: z.boolean(),
    featured: z.boolean(),
    is_demo: z.boolean(),
  })
  .superRefine((v, c) => {
    if (v.discount > (v.discount_type === "percent" ? 100 : v.unit_price))
      c.addIssue({
        code: "custom",
        path: ["discount"],
        message: "الخصم يتجاوز السعر أو 100% / Invalid discount",
      });
    if (v.discount_start && v.discount_end && v.discount_start > v.discount_end)
      c.addIssue({
        code: "custom",
        path: ["discount_end"],
        message: "نهاية الخصم تسبق البداية / Invalid dates",
      });
    if (v.published && !v.front_face)
      c.addIssue({
        code: "custom",
        path: ["front_face"],
        message: "أضف صورة الوجه الأمامي قبل النشر / Front image required",
      });
  });
export type SouqInput = z.infer<typeof souqSchema>;
/** Keep the prefix on the left and omit empty parts without extra spaces. */
export function serialNumberLine(item: { prefix?: string | null; serial: string }): string {
  return [item.prefix?.trim(), item.serial.trim()].filter(Boolean).join(" ");
}
export function salePrice(
  item: Pick<
    SouqItem,
    "unit_price" | "discount" | "discount_type" | "discount_start" | "discount_end"
  >,
  today = new Date().toISOString().slice(0, 10),
) {
  if (
    !item.discount ||
    (item.discount_start && today < item.discount_start) ||
    (item.discount_end && today > item.discount_end)
  )
    return Number(item.unit_price);
  return Math.max(
    0,
    item.discount_type === "percent"
      ? item.unit_price * (1 - Math.min(item.discount, 100) / 100)
      : item.unit_price - item.discount,
  );
}
/** Admin-only margin between the sale price and the purchase cost. */
export function profitMargin(sale: number, cost: number | null) {
  if (cost === null || !Number.isFinite(cost) || !Number.isFinite(sale)) return null;
  const amount = sale - cost;
  return { amount, percent: cost > 0 ? (amount / cost) * 100 : null };
}
/** Headlines in alphabetical order of the names shown in the current language. */
export function initialHeadlineId(
  current: number | null | undefined,
  headlines: readonly Pick<SouqHeadline, "id" | "name_ar" | "name_en">[],
): number | null {
  if (current != null) return current;
  const names = ["اصدار للتداول", "Regular Issue", "Circulating"].map(normalizeSearchText);
  return headlines.find((headline) =>
    [headline.name_ar, headline.name_en].some((name) => names.includes(normalizeSearchText(name))),
  )?.id ?? null;
}

export function sortHeadlinesByName<T extends Pick<SouqHeadline, "name_ar" | "name_en">>(
  headlines: readonly T[],
  lang: "ar" | "en",
): T[] {
  const name = (h: T) => (lang === "ar" ? h.name_ar || h.name_en : h.name_en || h.name_ar).trim();
  return [...headlines].sort((a, b) => name(a).localeCompare(name(b), lang));
}
export function canPurchase(
  item: Pick<SouqItem, "stock" | "sold" | "is_demo" | "published" | "deleted_at">,
) {
  return item.published && !item.deleted_at && !item.sold && !item.is_demo && item.stock > 0;
}
export function cartQuantity(
  item: Pick<SouqItem, "stock" | "sold" | "is_demo" | "published" | "deleted_at">,
  requested: number,
) {
  return canPurchase(item) ? Math.min(item.stock, Math.max(0, Math.floor(requested))) : 0;
}
export const emptyFilters = {
  continent: "",
  country: "",
  headline: "",
  denomination: "",
  yearFrom: "",
  yearTo: "",
  grade: "",
  condition: "",
  priceFrom: "",
  priceTo: "",
};
export type SouqFilters = typeof emptyFilters;
export function matchesSouq(
  item: SouqItem,
  note: { country_id: number; year_released: number; denomination: string },
  f: SouqFilters,
  links: { country_id: number; continent_id: number }[],
  currencyRate = 1,
) {
  const price = salePrice(item) * currencyRate;
  return (
    (!f.country || note.country_id === Number(f.country)) &&
    (!f.continent ||
      links.some(
        (l) => l.country_id === note.country_id && l.continent_id === Number(f.continent),
      )) &&
    (!f.headline || item.headline_id === Number(f.headline)) &&
    (!f.grade || item.grade_id === Number(f.grade)) &&
    (!f.condition || item.condition_ids.includes(Number(f.condition))) &&
    (!f.denomination || note.denomination === f.denomination) &&
    (!f.yearFrom || note.year_released >= Number(f.yearFrom)) &&
    (!f.yearTo || note.year_released <= Number(f.yearTo)) &&
    (!f.priceFrom || price >= Number(f.priceFrom)) &&
    (!f.priceTo || price <= Number(f.priceTo))
  );
}

/** Sort by the numeric Qurtas percentage; unrated grades remain last. */
export function sortGradesByQurtas<T extends Pick<SouqGrade, "qurtas_scale">>(
  grades: readonly T[],
): T[] {
  const rating = (grade: T) => {
    const percentage = grade.qurtas_scale.match(/(\d+(?:\.\d+)?)\s*%/);
    return percentage ? Number(percentage[1]) : -1;
  };
  return [...grades].sort((a, b) => rating(b) - rating(a));
}

/** PMG and Qurtas scale ratings of a grade, joined by a single separator. */
export function gradeScaleLine(
  grade: Pick<SouqGrade, "pmg_scale" | "qurtas_scale">,
): string {
  return [grade.pmg_scale, grade.qurtas_scale].filter(Boolean).join(" | ");
}

export type StoredCartEntry = { id: number; quantity: number };

/** Adds one unit of a purchasable item to the cart, capped by its current stock. */
export function addCartEntry(
  entries: StoredCartEntry[],
  item: Pick<SouqItem, "id" | "stock" | "sold" | "is_demo" | "published" | "deleted_at">,
): StoredCartEntry[] {
  if (!canPurchase(item)) return entries;
  const previous = entries.find((entry) => entry.id === item.id);
  return [
    ...entries.filter((entry) => entry.id !== item.id),
    { id: item.id, quantity: cartQuantity(item, (previous?.quantity ?? 0) + 1) },
  ];
}

/** Newest market additions first, limited to the requested count. */
export function latestSouqItems<T extends { id: number; created_at: string }>(
  items: T[],
  limit = 10,
): T[] {
  return [...items]
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
    .slice(0, limit);
}

/** Encyclopedia record ids that currently have at least one purchasable market item. */
export function purchasableNoteIds(
  items: Pick<
    SouqItem,
    "qurtapedia_id" | "stock" | "sold" | "is_demo" | "published" | "deleted_at"
  >[],
): Set<number> {
  return new Set(items.filter(canPurchase).map((item) => item.qurtapedia_id));
}

/** Admin market search: item code, serial, Q-ID, Pick or the country's Arabic or English name. */
export function matchesAdminSouqSearch(
  item: Pick<SouqItem, "order_code" | "serial">,
  note: { q_id: string; pick_id: string } | undefined,
  countryNames: readonly string[],
  search: string,
): boolean {
  const query = normalizeSearchText(search);
  if (!query) return true;
  return [item.order_code, item.serial, note?.q_id, note?.pick_id, ...countryNames].some(
    (value) => value && normalizeSearchText(value).includes(query),
  );
}
