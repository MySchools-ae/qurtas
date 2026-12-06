import { describe, expect, it } from "vitest";
import {
  conditionGuideInfo,
  filterConditionGuide,
  filterSerialPatterns,
  mergeConditionGuide,
  normalizeConditionIcon,
  serialPatterns,
} from "@/lib/condition-guide";
import type { SouqCondition } from "@/lib/souq";

describe("Condition guide", () => {
  it("contains all 30 requested symbols with unique vector icon keys", () => {
    expect(conditionGuideInfo).toHaveLength(30);
    expect(new Set(conditionGuideInfo.map((entry) => entry.icon)).size).toBe(30);
  });

  it("keeps existing record names as short descriptions and uses the new detail fields", () => {
    const row = {
      id: 20,
      icon: "pinhole",
      name_ar: "أثر دبوس مخصص",
      name_en: "Custom pinhole",
      detail_desc_ar: "شرح مفصل مخصص",
      detail_desc_en: "Custom detailed description",
      deleted_at: null,
    } satisfies SouqCondition;
    const entry = mergeConditionGuide([row]).find((item) => item.icon === "pinhole");
    expect(entry?.nameAr).toBe("أثر دبوس مخصص");
    expect(entry?.detailAr).toBe("شرح مفصل مخصص");
    expect(entry?.detailEn).toBe("Custom detailed description");
  });

  it("finds conditions by either language and narrows by category", () => {
    expect(filterConditionGuide(conditionGuideInfo, "بوليمير", "all").map((entry) => entry.icon)).toEqual(["polymer"]);
    expect(filterConditionGuide(conditionGuideInfo, "stapler", "all").map((entry) => entry.icon)).toEqual(["stapler-holes"]);
    expect(filterConditionGuide(conditionGuideInfo, "نادرة", "special").map((entry) => entry.icon)).toEqual(["rare"]);
    expect(filterConditionGuide(conditionGuideInfo, "نادرة", "damage")).toEqual([]);
  });

  it("retains legacy icon references when displaying existing items", () => {
    expect(normalizeConditionIcon("pin")).toBe("pinhole");
    expect(normalizeConditionIcon("pen")).toBe("writing");
    expect(normalizeConditionIcon("fold")).toBe("center-fold");
  });
});

describe("Serial pattern guide", () => {
  it("contains all 22 reference patterns", () => {
    expect(serialPatterns).toHaveLength(22);
  });

  it("searches names, formulas and concrete serial examples", () => {
    expect(filterSerialPatterns(serialPatterns, "الرادار الفائق").map((pattern) => pattern.id)).toEqual(["super-radar"]);
    expect(filterSerialPatterns(serialPatterns, "425/111524").map((pattern) => pattern.id)).toEqual(["super-radar"]);
    expect(filterSerialPatterns(serialPatterns, "ABCCBA").map((pattern) => pattern.id)).toEqual(["palindrome"]);
    expect(filterSerialPatterns(serialPatterns, "not-a-serial")).toEqual([]);
  });
});
