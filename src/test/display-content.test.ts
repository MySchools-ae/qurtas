import { describe, expect, it } from "vitest";
import { hasDisplayContent } from "@/lib/display-content";

describe("Available banknote content", () => {
  it("omits missing or whitespace-only field values", () => {
    for (const value of [null, undefined, "", " \n\t ", "\u200b"]) {
      expect(hasDisplayContent(value)).toBe(false);
    }
  });
  it("omits empty rich text without hiding written articles", () => {
    for (const value of ["<p><br></p>", "<p>&nbsp;</p>", "<p><strong> </strong></p>", "<p>&#160;</p>"]) {
      expect(hasDisplayContent(value)).toBe(false);
    }
    expect(hasDisplayContent("<p>توقيع المحافظ</p>")).toBe(true);
  });
  it("preserves available Arabic, English and zero values", () => {
    for (const value of ["توقيع", "Signature", 0, "0", 1973]) {
      expect(hasDisplayContent(value)).toBe(true);
    }
  });
});