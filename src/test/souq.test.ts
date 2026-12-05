import { describe, it, expect } from "vitest";
import {
  salePrice,
  canPurchase,
  cartQuantity,
  souqSchema,
  matchesSouq,
  emptyFilters,
  gradeScaleLine,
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
