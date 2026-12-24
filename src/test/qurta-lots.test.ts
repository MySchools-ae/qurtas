import { describe, it, expect } from "vitest";
import { lotSummary, sortLots, cartStockFits, lotSchema, lotCartItem, selectableLotItems } from "@/lib/qurta-lots";
import type { SouqItem } from "@/lib/souq";
const item = (id: number, price: number, stock = 3): SouqItem =>
  ({
    id,
    unit_price: price,
    stock,
    published: true,
    sold: false,
    is_demo: false,
    deleted_at: null,
    discount: 0,
    discount_type: "percent",
    discount_start: null,
    discount_end: null,
  }) as SouqItem;
const lot = { id: 1, published: true, deleted_at: null, discount_percent: 5 };
const links = [
  { lot_id: 1, item_id: 1, units: 1, position: 0 },
  { lot_id: 1, item_id: 2, units: 1, position: 1 },
];
describe("QurtaLots business rules", () => {
  it("offers only available market pieces, never sold, display-only, depleted, hidden or archived pieces", () => {
    const items = [
      item(1, 10),
      { ...item(2, 10), sold: true },
      { ...item(3, 10), is_demo: true },
      item(4, 10, 0),
      { ...item(5, 10), published: false },
      { ...item(6, 10), deleted_at: "2026-12-24" },
    ];
    expect(selectableLotItems(items, [], 0).map((i) => i.id)).toEqual([1]);
    expect(selectableLotItems(items, [2], 2).map((i) => i.id)).toEqual([1]);
  });
  it("excludes pieces selected in other rows while retaining the current available selection", () => {
    expect(selectableLotItems([item(1, 10), item(2, 10), item(3, 10)], [1, 2], 1).map((i) => i.id)).toEqual([1, 3]);
  });
  it("discounts the combined displayed price once, rounding only the lot total", () => {
    const s = lotSummary(lot, links, [item(1, 0.05), item(2, 0.05)]);
    expect(s.normal).toBe(0.1);
    expect(s.price).toBe(0.1);
  });
  it("uses current market sale prices without modifying individual prices", () => {
    const a = { ...item(1, 100), discount: 10 };
    const b = item(2, 50);
    const s = lotSummary({ ...lot, discount_percent: 20 }, links, [a, b]);
    expect(s.normal).toBe(140);
    expect(s.price).toBe(112);
    expect(a.discount).toBe(10);
  });
  it("sorts textual codes ascending with numeric segments", () => {
    expect(
      sortLots([
        { id: 1, sort_code: "A10" },
        { id: 2, sort_code: "B1" },
        { id: 3, sort_code: "A2" },
        { id: 4, sort_code: "" },
      ]).map((l) => l.sort_code),
    ).toEqual(["A2", "A10", "B1", ""]);
  });
  it("counts complete lots from the least available stock", () => {
    expect(
      lotSummary(lot, [{ ...links[0]!, units: 2 }, links[1]!], [item(1, 10, 7), item(2, 20, 5)])
        .stock,
    ).toBe(3);
  });
  it("keeps a partially depleted item until its stock reaches zero", () => {
    expect(lotSummary(lot, links, [item(1, 10, 1), item(2, 20, 5)]).visible).toBe(true);
  });
  it("removes depleted pieces from totals and hides a one-banknote lot", () => {
    const s = lotSummary(lot, links, [item(1, 10, 0), item(2, 20)]);
    expect(s.normal).toBe(20);
    expect(s.visible).toBe(false);
    expect(s.stock).toBe(0);
  });
  it("does not expose unpublished or archived lots as purchasable", () => {
    expect(
      lotSummary({ ...lot, published: false }, links, [item(1, 10), item(2, 20)]).visible,
    ).toBe(false);
    expect(
      lotSummary({ ...lot, deleted_at: "2026-12-24" }, links, [item(1, 10), item(2, 20)]).visible,
    ).toBe(false);
  });
  it("rejects overlapping lot and individual requests exceeding shared stock", () => {
    expect(
      cartStockFits(
        [
          { id: 1, units: 2 },
          { id: 1, units: 2 },
        ],
        [item(1, 10, 3)],
      ),
    ).toBe(false);
    expect(
      cartStockFits(
        [
          { id: 1, units: 2 },
          { id: 1, units: 1 },
        ],
        [item(1, 10, 3)],
      ),
    ).toBe(true);
  });
  it("rejects repeated pieces within the same saved lot", () => {
    expect(
      lotSchema.safeParse({
        name_ar: "مجموعة",
        name_en: "Lot",
        sort_code: "A2",
        discount_percent: 5,
        published: true,
        items: [
          { item_id: 1, units: 1 },
          { item_id: 1, units: 1 },
        ],
      }).success,
    ).toBe(false);
  });
});
