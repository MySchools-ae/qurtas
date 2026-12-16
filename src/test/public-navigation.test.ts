import { describe, expect, it } from "vitest";
import {
  isVisitorNavigationActive,
  visitorNavigation,
} from "@/components/geography/public-navigation";

describe("visitor navigation", () => {
  it("places the three guides directly after Souq Qurtas", () => {
    expect(visitorNavigation.map((item) => item.key)).toEqual([
      "home",
      "public-qurtapedia",
      "souq",
      "collector-guide",
      "symbols-guide",
      "faq",
      "membership",
    ]);
    expect(visitorNavigation.slice(3, 6).map((item) => item.path)).toEqual([
      "/guide/grading",
      "/efficiencies",
      "/guide/faq",
    ]);
  });

  it("keeps encyclopedia details on the encyclopedia navigation item", () => {
    expect(isVisitorNavigationActive("/qurtapedia/uae-1973", "public-qurtapedia")).toBe(true);
    expect(isVisitorNavigationActive("/souq", "public-qurtapedia")).toBe(false);
    expect(isVisitorNavigationActive("/guide/faq", "faq")).toBe(true);
  });
});
