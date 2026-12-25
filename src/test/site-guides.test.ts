import { describe, expect, it } from "vitest";
import {
  estimatePoints,
  guideBlock,
  guideChanged,
  guideSchema,
  pointsShare,
  tierYears,
  type SiteGuide,
} from "@/lib/site-guides";
import { parseLibrarySearch } from "@/lib/site-media";
import type { Tier } from "@/lib/membership";

const tier = (values: Partial<Tier>): Tier => ({
  level: 3,
  code: "3",
  color: "green",
  name_ar: "الخضراء",
  name_en: "Green",
  spend_threshold: 3500,
  years_with_purchases: 2,
  years_without_purchases: 2,
  listing_fee_percent: 2.5,
  free_listings: 0,
  points_rate_year1: 2,
  points_rate_year2: 2,
  points_rate_later: 2,
  points_min_order: 0,
  ...values,
});
const level1 = tier({ level: 1, points_rate_year1: 0.5, points_rate_year2: 0.5, points_rate_later: 0.5, points_min_order: 500 });
const level2 = tier({ level: 2, points_rate_year1: 1, points_rate_year2: 1.5, points_rate_later: 1.5 });
const level8 = tier({ level: 8, points_rate_year1: 4, points_rate_year2: 4.5, points_rate_later: 5 });
const guide: SiteGuide = {
  slug: "rewards",
  title_ar: "نقاط مكافآت قرطاس",
  title_en: "Qurtas Rewards",
  description_ar: "",
  description_en: "",
  example_ar: "<p>مثال</p>",
  example_en: "<p>Example</p>",
  example_visible: true,
  notice_ar: "<p>قسائم</p>",
  notice_en: "<p>Vouchers</p>",
  notice_visible: true,
  revision: 1,
  updated_at: "2026-12-25T05:00:00Z",
};

describe("points calculator", () => {
  it("gives 20 points for a 1,000 dirham purchase at the level 3 rate of 2%", () => {
    expect(estimatePoints(tier({}), 1, 1000)).toEqual({ rate: 2, points: 20, belowMinimum: false });
  });
  it("earns level 1 points only on orders above 500 dirhams", () => {
    expect(estimatePoints(level1, 1, 500)).toEqual({ rate: 0, points: 0, belowMinimum: true });
    expect(estimatePoints(level1, 1, 1330).points).toBe(6.65);
  });
  it("uses 1% in the first year of level 2 and 1.5% afterwards", () => {
    expect(tierYears(level2)).toEqual([1, 2]);
    expect(estimatePoints(level2, 1, 1000).points).toBe(10);
    expect(estimatePoints(level2, 2, 1000).points).toBe(15);
  });
  it("steps level 8 through 4%, 4.5% and 5%", () => {
    expect(tierYears(level8)).toEqual([1, 2, 3]);
    expect([1, 2, 3].map((year) => estimatePoints(level8, year as 1 | 2 | 3, 1000).points)).toEqual([40, 45, 50]);
  });
  it("gives nothing for an empty or negative amount", () => {
    expect(estimatePoints(tier({}), 1, 0).points).toBe(0);
    expect(estimatePoints(tier({}), 1, Number.NaN).points).toBe(0);
  });
  it("states the rate as a share of purchase value", () => {
    expect(pointsShare(tier({}), "ar")).toEqual({ rate: "2% من قيمة المشتريات", details: [] });
    expect(pointsShare(level1, "ar").details).toEqual(["للطلبات التي تتجاوز 500 درهم فقط"]);
    expect(pointsShare(level2, "en")).toEqual({
      rate: "1% – 1.5% of purchase value",
      details: ["1% in year 1, then 1.5%"],
    });
  });
});

describe("guide content", () => {
  it("hides a block the administrator hid or emptied", () => {
    expect(guideBlock("<p>مثال</p>", true)).toBe("<p>مثال</p>");
    expect(guideBlock("<p>مثال</p>", false)).toBeNull();
    expect(guideBlock("<p></p>", true)).toBeNull();
  });
  it("detects text and visibility edits", () => {
    expect(guideChanged(guide, guide)).toBe(false);
    expect(guideChanged({ ...guide, notice_visible: false }, guide)).toBe(true);
    expect(guideChanged({ ...guide, example_en: "" }, guide)).toBe(true);
  });
  it("accepts only the two guide pages and requires both titles", () => {
    expect(guideSchema.safeParse(guide).success).toBe(true);
    expect(guideSchema.safeParse({ ...guide, slug: "terms" }).success).toBe(false);
    expect(guideSchema.safeParse({ ...guide, title_en: " " }).success).toBe(false);
  });
  it("keeps the guides tab and chosen page in the address", () => {
    expect(parseLibrarySearch({ tab: "guides", guide: "rewards" })).toEqual({ tab: "guides", guide: "rewards" });
    expect(parseLibrarySearch({ tab: "guides", guide: "other" })).toEqual({ tab: "guides" });
  });
});
