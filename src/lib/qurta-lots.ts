import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
import { canPurchase, salePrice, type SouqItem } from "./souq";
import { round2 } from "./checkout";
export type QurtaLot = Tables<"qurta_lots">;
export type LotLink = Tables<"qurta_lot_items">;
export const lotSchema = z
  .object({
    id: z.number().int().positive().optional(),
    name_ar: z.string().trim().min(1).max(150),
    name_en: z.string().trim().min(1).max(150),
    sort_code: z.string().trim().max(40),
    discount_percent: z.number().min(0).max(100),
    published: z.boolean(),
    items: z
      .array(
        z.object({
          item_id: z.number().int().positive(),
          units: z.number().int().min(1).max(1000),
        }),
      )
      .min(2)
      .max(100),
  })
  .refine(
    (v) => new Set(v.items.map((i) => i.item_id)).size === v.items.length,
    "القطعة مكررة / Duplicate item",
  );
export type LotInput = z.infer<typeof lotSchema>;
/** Only available market pieces may be selected; keep the current eligible selection. */
export function selectableLotItems(items: readonly SouqItem[], excluded: readonly number[], value: number) {
  return items.filter((item) => canPurchase(item) && (!excluded.includes(item.id) || item.id === value));
}
/** Natural ascending codes: A2 before A10; empty codes last, stable id tie-breaker. */
export function sortLots<T extends { sort_code: string; id: number }>(lots: readonly T[]): T[] {
  return [...lots].sort((a, b) =>
    !a.sort_code.trim() !== !b.sort_code.trim()
      ? a.sort_code.trim()
        ? -1
        : 1
      : a.sort_code.localeCompare(b.sort_code, "en", { numeric: true, sensitivity: "base" }) ||
        a.id - b.id,
  );
}
/** Discount once on the sum of currently displayed individual prices, never on each line. */
export function lotSummary(
  lot: Pick<QurtaLot, "id" | "discount_percent" | "published" | "deleted_at">,
  links: readonly LotLink[],
  items: readonly SouqItem[],
) {
  const rows = links
    .filter((l) => l.lot_id === lot.id)
    .sort((a, b) => a.position - b.position)
    .flatMap((l) => {
      const item = items.find((i) => i.id === l.item_id);
      return item && canPurchase(item) ? [{ item, units: l.units }] : [];
    });
  const normal = rows.reduce((sum, r) => sum + salePrice(r.item) * r.units, 0);
  const price = round2(normal * (1 - lot.discount_percent / 100));
  const stock =
    rows.length >= 2 ? Math.min(...rows.map((r) => Math.floor(r.item.stock / r.units))) : 0;
  return {
    rows,
    normal,
    price,
    stock,
    visible: lot.published && !lot.deleted_at && rows.length >= 2 && stock > 0,
  };
}
/** Negative cart ids distinguish a whole lot from individual market items without changing old carts. */
export function lotCartItem(
  lot: QurtaLot,
  summary: ReturnType<typeof lotSummary>,
  name: string,
): SouqItem | null {
  const first = summary.rows[0]?.item;
  if (!first || !summary.visible) return null;
  return {
    ...first,
    id: -lot.id,
    order_code: name,
    unit_price: summary.price,
    discount: 0,
    discount_start: null,
    discount_end: null,
    stock: summary.stock,
    sold: false,
    is_demo: false,
    published: true,
    deleted_at: null,
    description_ar: summary.rows.map((r) => `${r.item.order_code} × ${r.units}`).join(" · "),
    description_en: summary.rows.map((r) => `${r.item.order_code} × ${r.units}`).join(" · "),
  };
}
/** Aggregate overlapping singles/lots so their combined requested quantity cannot exceed stock. */
export function cartStockFits(
  requests: readonly { id: number; units: number }[],
  items: readonly Pick<SouqItem, "id" | "stock">[],
) {
  const totals = new Map<number, number>();
  for (const r of requests) totals.set(r.id, (totals.get(r.id) ?? 0) + r.units);
  return [...totals].every(([id, units]) => units <= (items.find((i) => i.id === id)?.stock ?? 0));
}
