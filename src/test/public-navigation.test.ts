import { describe, expect, it } from "vitest";
import {
  isVisitorNavigationActive,
  visitorNavigation,
} from "@/components/geography/public-navigation";

describe("visitor navigation", () => {
  it("places QurtaLots after Souq Qurtas followed by the guides", () => {
    expect(visitorNavigation.map((item) => item.key)).toEqual([
      "home",
      "public-qurtapedia",
      "souq",
      "lots",
      "collector-guide",
      "symbols-guide",
      "faq",
      "membership",
    ]);
    expect(visitorNavigation.slice(4, 7).map((item) => item.path)).toEqual([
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
