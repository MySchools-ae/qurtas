import { describe, it, expect } from "vitest";
import {
  salePrice,
  canPurchase,
  cartQuantity,
  souqSchema,
  matchesSouq,
  emptyFilters,
  gradeScaleLine,
  sortGradesByQurtas,
  sortHeadlinesByName,
  initialHeadlineId,
  profitMargin,
  serialNumberLine,
} from "@/lib/souq";
import type { SouqItem } from "@/lib/souq";
const price = {
  unit_price: 150,
  discount: 10,
  discount_type: "percent",
  discount_start: "2026-12-01",
  discount_end: "2026-12-04",
};
const available = { stock: 1, sold: false, is_demo: false, published: true, deleted_at: null };
describe("Souq rules", () => {
  it("places the prefix before the serial with exactly one space", () => {
    expect(serialNumberLine({ prefix: "2F", serial: "1234567" })).toBe("2F 1234567");
  });
  it("shows only the serial when the prefix is blank or omitted", () => {
    expect(serialNumberLine({ prefix: "", serial: "1234567" })).toBe("1234567");
    expect(serialNumberLine({ prefix: "   ", serial: "0012345" })).toBe("0012345");
    expect(serialNumberLine({ serial: "1234567" })).toBe("1234567");
  });
  it("applies 10 percent discount to AED 150 inside inclusive date range", () => {
    expect(salePrice(price, "2026-12-01")).toBe(135);
    expect(salePrice(price, "2026-12-04")).toBe(135);
    expect(salePrice(price, "2026-12-05")).toBe(150);
    expect(salePrice(price, "2026-11-30")).toBe(150);
  });
  it("subtracts a fixed AED discount", () =>
    expect(salePrice({ ...price, discount_type: "amount" }, "2026-12-04")).toBe(140));
  it("sold pieces cannot be purchased", () =>
    expect(canPurchase({ ...available, sold: true })).toBe(false));
  it("display samples cannot be purchased", () =>
    expect(canPurchase({ ...available, is_demo: true })).toBe(false));
  it("unique pieces cannot exceed stock one", () => expect(cartQuantity(available, 4)).toBe(1));
  it("unpublished or archived pieces cannot be purchased", () => {
    expect(canPurchase({ ...available, published: false })).toBe(false);
    expect(canPurchase({ ...available, deleted_at: "2026-12-04" })).toBe(false);
  });
  it("filters prices in the selected presentation currency", () => {
    const item = {
      ...price,
      discount: 0,
      condition_ids: [],
      headline_id: null,
      grade_id: null,
    } as unknown as SouqItem;
    const note = { country_id: 1, year_released: 1973, denomination: "1" };
    expect(
      matchesSouq(item, note, { ...emptyFilters, priceFrom: "140", priceTo: "145" }, [], 0.95),
    ).toBe(true);
    expect(
      matchesSouq(item, note, { ...emptyFilters, priceFrom: "140", priceTo: "145" }, [], 1),
    ).toBe(false);
  });
  it("rejects discount greater than 100 percent", () => {
    const v = {
      qurtapedia_id: 3,
      order_code: "test",
      headline_id: null,
      grade_id: null,
      condition_ids: [],
      serial: "",
      serial_color: "default",
      front_face: "https://example.com/n.png",
      back_face: "",
      additional_images: [],
      description_ar: "",
      description_en: "",
      unit_price: 150,
      purchase_price: null,
      purchase_date: null,
      buyer_member_id: "",
      discount: 101,
      discount_type: "percent",
      discount_start: null,
      discount_end: null,
      ...available,
      featured: false,
    };
    expect(souqSchema.safeParse(v).success).toBe(false);
    expect(souqSchema.safeParse({ ...v, discount: 10 }).success).toBe(true);
    expect(souqSchema.safeParse({ ...v, discount: 10, serial_color: "#be2244" }).success).toBe(
      true,
    );
  });
});

describe("Grade scale line", () => {
  it("orders Qurtas ratings numerically from Q 100% down to Q 1%", () => {
    const grades = ["[Q 1%]", "[Q 9%]", "[Q 100%]", "[Q 50%]", "[Q 10%]"].map(
      (qurtas_scale) => ({ qurtas_scale }),
    );
    expect(sortGradesByQurtas(grades).map((grade) => grade.qurtas_scale)).toEqual([
      "[Q 100%]",
      "[Q 50%]",
      "[Q 10%]",
      "[Q 9%]",
      "[Q 1%]",
    ]);
    expect(grades[0]?.qurtas_scale).toBe("[Q 1%]");
  });
  it("keeps missing ratings last and equal ratings in their existing order", () => {
    const grades = [
      { id: 1, qurtas_scale: "" },
      { id: 2, qurtas_scale: "[Q 50%]" },
      { id: 3, qurtas_scale: "[Q 50%]" },
      { id: 4, qurtas_scale: "[Q 1%]" },
    ];
    expect(sortGradesByQurtas(grades).map((grade) => grade.id)).toEqual([2, 3, 4, 1]);
  });
  it("joins both scale ratings with a single separator", () => {
    expect(gradeScaleLine({ pmg_scale: "70/70 EPQ", qurtas_scale: "[Q 100%]" })).toBe(
      "70/70 EPQ | [Q 100%]",
    );
  });
  it("shows only the rating that exists", () => {
    expect(gradeScaleLine({ pmg_scale: "70/70 EPQ", qurtas_scale: "" })).toBe("70/70 EPQ");
    expect(gradeScaleLine({ pmg_scale: "", qurtas_scale: "[Q 100%]" })).toBe("[Q 100%]");
    expect(gradeScaleLine({ pmg_scale: "", qurtas_scale: "" })).toBe("");
  });
});

import { addCartEntry, latestSouqItems, purchasableNoteIds } from "@/lib/souq";
describe("Souq links with the homepage and encyclopedia", () => {
  const stock = { stock: 2, sold: false, is_demo: false, published: true, deleted_at: null };
  it("shows only the latest 10 market additions, newest first", () => {
    const items = Array.from({ length: 12 }, (_, i) => ({
      id: i + 1,
      created_at: `2026-12-${String(i + 1).padStart(2, "0")}T00:00:00Z`,
    }));
    const latest = latestSouqItems(items);
    expect(latest).toHaveLength(10);
    expect(latest[0]?.id).toBe(12);
    expect(latest[9]?.id).toBe(3);
  });
  it("marks a banknote as available only while a piece can be purchased", () => {
    const ids = purchasableNoteIds([
      { ...stock, qurtapedia_id: 1 },
      { ...stock, qurtapedia_id: 2, sold: true },
      { ...stock, qurtapedia_id: 3, stock: 0 },
    ]);
    expect([...ids]).toEqual([1]);
  });
  it("adds to the cart without exceeding stock and ignores sold pieces", () => {
    let cart = addCartEntry([], { ...stock, id: 5 });
    cart = addCartEntry(cart, { ...stock, id: 5 });
    cart = addCartEntry(cart, { ...stock, id: 5 });
    expect(cart).toEqual([{ id: 5, quantity: 2 }]);
    expect(addCartEntry([], { ...stock, id: 6, sold: true })).toEqual([]);
  });
});

describe("Souq admin form rules", () => {
  const managedHeadlines = [
    { id: 8, name_ar: "نموذج", name_en: "Specimen" },
    { id: 12, name_ar: "اصدار للتداول", name_en: "Regular Issue" },
  ];
  it("defaults an empty new or edited headline to the managed regular issue", () => {
    expect(initialHeadlineId(undefined, managedHeadlines)).toBe(12);
    expect(initialHeadlineId(null, managedHeadlines)).toBe(12);
    expect(initialHeadlineId(null, [{ id: 7, name_ar: "إصدار للتداول", name_en: "" }])).toBe(7);
  });
  it("preserves the administrator's existing headline selection", () => {
    expect(initialHeadlineId(8, managedHeadlines)).toBe(8);
  });
  it("does not invent a headline identifier if regular issue is unavailable", () => {
    expect(initialHeadlineId(null, [managedHeadlines[0]!])).toBeNull();
  });
  const headlines = [
    { name_ar: "نموذج", name_en: "Specimen" },
    { name_ar: "إصدار أول", name_en: "First issue" },
    { name_ar: "خطأ طباعي", name_en: "Error note" },
  ];
  it("lists card headlines alphabetically in Arabic", () =>
    expect(sortHeadlinesByName(headlines, "ar").map((h) => h.name_ar)).toEqual([
      "إصدار أول",
      "خطأ طباعي",
      "نموذج",
    ]));
  it("lists card headlines alphabetically in English without changing the source", () => {
    expect(sortHeadlinesByName(headlines, "en").map((h) => h.name_en)).toEqual([
      "Error note",
      "First issue",
      "Specimen",
    ]);
    expect(headlines[0]?.name_en).toBe("Specimen");
  });
  it("computes the margin between sale price 150 and purchase cost 100", () =>
    expect(profitMargin(150, 100)).toEqual({ amount: 50, percent: 50 }));
  it("has no margin without a purchase cost", () => expect(profitMargin(150, null)).toBeNull());
});
