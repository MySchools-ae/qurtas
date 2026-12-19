import { describe, it, expect } from "vitest";
import {
  compareQId,
  compareAdminNotes,
  noteAdminSort,
  type Banknote,
  buildQId,
  banknoteName,
  updateNoteFormField,
  DEFAULT_ISSUE_TYPE,
  DEFAULT_MATERIAL_AR,
  DEFAULT_MATERIAL_EN,
  issueTypeLabel,
  issueTypeOptions,
  noteImages,
  noteSchema,
  sortNotesByPickId,
  videoEmbed,
} from "@/lib/qurtapedia";
import {
  displayBanknoteIssueDate,
  formatIsoToDmy,
  normalizeDmy,
  parseDmyToIso,
  resolveBanknoteIssueDate,
} from "@/lib/date";
import { redactPixels, normalizedRect } from "@/lib/banknote-image";
const valid = {
  q_id: "ARE-1973-1-1a",
  pick_id: "1a",
  country_id: 4,
  country_code: "ARE",
  year_released: 1973,
  denomination: "1",
  slug: "are-1973-1-1a",
  published: true,
  featured: false,
  tags: "",
  additional_images: [],
};
describe("QurtaPedia rules", () => {
  it("automatically names the Arabic banknote using denomination then a space then unit", () => {
    expect(banknoteName("5", "دينار")).toBe("5 دينار");
    let values = updateNoteFormField({}, "denomination", "5");
    values = updateNoteFormField(values, "unit_ar", "دينار");
    expect(values["name_ar"]).toBe("5 دينار");
    values = updateNoteFormField(values, "denomination", "10");
    expect(values["name_ar"]).toBe("10 دينار");
    values = updateNoteFormField(values, "unit_ar", "درهم");
    expect(values["name_ar"]).toBe("10 درهم");
  });
  it("keeps the administrator's edited Arabic name when denomination or unit changes", () => {
    let values = { denomination: "5", unit_ar: "دينار", name_ar: "5 دينار" };
    values = updateNoteFormField(values, "name_ar", "خمسة دنانير تذكارية") as typeof values;
    expect(values.name_ar).toBe("خمسة دنانير تذكارية");
    expect(updateNoteFormField(values, "denomination", "10")["name_ar"]).toBe("خمسة دنانير تذكارية");
    expect(updateNoteFormField(values, "unit_ar", "درهم")["name_ar"]).toBe("خمسة دنانير تذكارية");
  });
  it("automatically names the English banknote and updates denomination and English unit", () => {
    let values = updateNoteFormField({}, "denomination", "5");
    values = updateNoteFormField(values, "unit_en", "Dinar");
    expect(values["name_en"]).toBe("5 Dinar");
    values = updateNoteFormField(values, "denomination", "10");
    expect(values["name_en"]).toBe("10 Dinar");
    values = updateNoteFormField(values, "unit_en", "Dirham");
    expect(values["name_en"]).toBe("10 Dirham");
  });
  it("preserves custom English names independently of automatic Arabic names", () => {
    let values = { denomination: "5", unit_ar: "دينار", unit_en: "Dinar", name_ar: "5 دينار", name_en: "5 Dinar" };
    values = updateNoteFormField(values, "name_en", "Five commemorative dinars") as typeof values;
    values = updateNoteFormField(values, "denomination", "10") as typeof values;
    expect(values.name_en).toBe("Five commemorative dinars");
    expect(values.name_ar).toBe("10 دينار");
    expect(updateNoteFormField(values, "unit_en", "Dirham")["name_en"]).toBe("Five commemorative dinars");
  });
  it("keeps custom Arabic names while continuing to update automatic English names", () => {
    const values = updateNoteFormField({ denomination: "5", unit_ar: "دينار", unit_en: "Dinar", name_ar: "خمسة دنانير", name_en: "5 Dinar" }, "denomination", "10");
    expect(values["name_ar"]).toBe("خمسة دنانير");
    expect(values["name_en"]).toBe("10 Dinar");
  });
  it("takes issue types only from card headlines and uses bilingual labels", () => {
    const headlines = [{ name_ar: "إصدار خاص", name_en: "Special issue" }];
    expect(issueTypeOptions(headlines, "", "ar")).toEqual([{ value: "Special issue", label: "إصدار خاص" }]);
    expect(issueTypeOptions(headlines, "", "en")).toEqual([{ value: "Special issue", label: "Special issue" }]);
  });
  it("displays the managed Arabic issue type for an English stored value", () => {
    const headlines = [{ name_ar: "اصدار للتداول", name_en: "Regular Issue" }];
    expect(issueTypeLabel("Regular Issue", true, headlines)).toBe("اصدار للتداول");
    expect(issueTypeLabel("Regular Issue", false, headlines)).toBe("Regular Issue");
    expect(issueTypeLabel("اصدار للتداول", false, headlines)).toBe("Regular Issue");
    expect(issueTypeLabel("Circulating", true, headlines)).toBe("اصدار للتداول");
    expect(issueTypeLabel("Older custom issue", true, headlines)).toBe("Older custom issue");
  });
  it("preserves existing issue types even when absent from current headlines", () => {
    expect(issueTypeOptions([], "Circulating", "ar")).toEqual([{ value: "Circulating", label: "إصدار للتداول" }]);
    expect(issueTypeOptions([{ name_ar: "للتداول", name_en: "Circulation" }], "Circulating", "ar"))
      .toEqual([{ value: "Circulating", label: "للتداول" }]);
    expect(issueTypeOptions([{ name_ar: "إصدار خاص", name_en: "Special issue" }], "إصدار خاص", "en"))
      .toEqual([{ value: "إصدار خاص", label: "Special issue" }]);
  });
  it("generates ARE-1973-1-1a and progressive empty segments", () => {
    expect(buildQId("ARE", "1973", "", "")).toBe("ARE-1973--");
    expect(buildQId("ARE", "1973", "1", "")).toBe("ARE-1973-1-");
    expect(buildQId("ARE", "1973", "1", "1a")).toBe("ARE-1973-1-1a");
  });
  it("uses an edited country code in the generated ID", () => {
    expect(buildQId("SAU", "1973", "1", "1a")).toBe("SAU-1973-1-1a");
    expect(buildQId("QATDU", "1966", "1", "1")).toBe("QATDU-1966-1-1");
  });
  it("accepts country codes up to 8 uppercase letters and rejects 9 letters", () => {
    expect(noteSchema.safeParse({ ...valid, country_code: "QATDU" }).success).toBe(true);
    expect(noteSchema.safeParse({ ...valid, country_code: "ABCDEFGH" }).success).toBe(true);
    expect(noteSchema.safeParse({ ...valid, country_code: "ABCDEFGHI" }).success).toBe(false);
  });
  it("permits manual Q-ID instead of forcing the generated value", () => {
    expect(noteSchema.parse({ ...valid, q_id: "ARE-SPECIAL-1a" }).q_id).toBe("ARE-SPECIAL-1a");
  });
  it("retains more than two banknote images and bilingual captions", () => {
    const images = Array.from({ length: 5 }, (_, i) => ({
      url: `https://example.org/${i}.png`,
      thumbnail: "",
      label_ar: `صورة ${i}`,
      label_en: `Image ${i}`,
    }));
    expect(
      noteSchema.parse({ ...valid, additional_images: images }).additional_images,
    ).toHaveLength(5);
    expect(noteImages(images)[4]?.label_ar).toBe("صورة 4");
  });
  it("does not create a separate TBB field", () => {
    expect(Object.keys(noteSchema.parse({ ...valid, tbb_id: "B101a" }))).not.toContain("tbb_id");
  });
  it("requires a country, denomination and Pick code", () => {
    expect(noteSchema.safeParse({ ...valid, country_id: 0 }).success).toBe(false);
    expect(noteSchema.safeParse({ ...valid, denomination: "" }).success).toBe(false);
    expect(noteSchema.safeParse({ ...valid, pick_id: "" }).success).toBe(false);
  });
  it("only embeds trusted YouTube or Vimeo URLs", () => {
    expect(videoEmbed("YouTube", "https://youtu.be/dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
    expect(videoEmbed("Vimeo", "https://vimeo.com/123456")).toBe(
      "https://player.vimeo.com/video/123456",
    );
    expect(videoEmbed("YouTube", "https://evil.example/watch?v=dQw4w9WgXcQ")).toBe(null);
  });
  it("normalizes rectangles drawn in reverse", () => {
    expect(normalizedRect({ x: 8, y: 9 }, { x: 2, y: 3 })).toEqual({
      x: 2,
      y: 3,
      width: 6,
      height: 6,
    });
  });
  it.each(["fill", "blur"] as const)(
    "removes original serial pixels in %s mode and preserves outside pixels",
    (mode) => {
      const data = new Uint8ClampedArray(8 * 8 * 4).fill(220);
      for (let i = 3; i < data.length; i += 4) data[i] = 255;
      for (let y = 2; y < 6; y++)
        for (let x = 2; x < 6; x++) for (let c = 0; c < 3; c++) data[(y * 8 + x) * 4 + c] = 0;
      redactPixels({ data, width: 8, height: 8 }, { x: 2, y: 2, width: 4, height: 4 }, mode);
      expect(data[(3 * 8 + 3) * 4]).toBe(220);
      expect(data[0]).toBe(220);
    },
  );
  it("masks multiple independent serial rectangles", () => {
    const data = new Uint8ClampedArray(12 * 8 * 4).fill(200);
    for (const x of [2, 8]) for (let y = 2; y < 4; y++) data[(y * 12 + x) * 4] = 0;
    for (const x of [2, 8])
      redactPixels({ data, width: 12, height: 8 }, { x, y: 2, width: 1, height: 2 }, "fill");
    expect(data[(2 * 12 + 2) * 4]).toBe(200);
    expect(data[(2 * 12 + 8) * 4]).toBe(200);
  });
  it("parses, normalizes, and formats dates in dd/mm/yyyy", () => {
    expect(parseDmyToIso("02/12/1971")).toBe("1971-12-02");
    expect(normalizeDmy("2/5/1973")).toBe("02/05/1973");
    expect(formatIsoToDmy("1971-12-02")).toBe("02/12/1971");
    expect(parseDmyToIso("31/02/2024")).toBe(null);
    expect(parseDmyToIso("1971-12-02")).toBe(null);
  });
  it("keeps empty issue dates empty for encyclopedia and market details", () => {
    const resolved = resolveBanknoteIssueDate("", 1973);
    expect(resolved).toEqual({ date_released: null, date_released_text: "" });
    const parsed = noteSchema.parse({ ...valid, year_released: 1973, date_released: null });
    expect(parsed.date_released).toBe(null);
    expect(parsed.date_released_text).toBe("");
    expect(
      displayBanknoteIssueDate({
        date_released: parsed.date_released,
        date_released_text: parsed.date_released_text,
        year_released: parsed.year_released,
      }),
    ).toBe("");
    expect(displayBanknoteIssueDate({ date_released: null, year_released: 1973 })).toBe("");
    expect(displayBanknoteIssueDate({ date_released: null, date_released_text: "  ", year_released: 1973 })).toBe("");
  });
  it("never keeps or shows the issue year as an issue date", () => {
    expect(resolveBanknoteIssueDate("1979", 1979)).toEqual({ date_released: null, date_released_text: "" });
    const parsed = noteSchema.parse({ ...valid, year_released: 1979, date_released: null, date_released_text: "1979" });
    expect(parsed.date_released_text).toBe("");
    expect(displayBanknoteIssueDate({ date_released: null, date_released_text: "1979", year_released: 1979 })).toBe("");
  });
  it("keeps full dd/mm/yyyy issue dates when entered", () => {
    const resolved = resolveBanknoteIssueDate("19/05/1973", 1973);
    expect(resolved).toEqual({ date_released: "1973-05-19", date_released_text: "19/05/1973" });
    expect(
      displayBanknoteIssueDate({
        date_released: "1973-05-19",
        date_released_text: "19/05/1973",
        year_released: 1973,
      }),
    ).toBe("19/05/1973");
  });
  it("defaults material to ورقية / Paper and issue type to للتداول", () => {
    expect(DEFAULT_MATERIAL_AR).toBe("ورقية");
    expect(DEFAULT_MATERIAL_EN).toBe("Paper");
    expect(DEFAULT_ISSUE_TYPE).toBe("Circulating");
    expect(issueTypeLabel("Circulating", true)).toBe("إصدار للتداول");
    expect(issueTypeLabel("Circulating", false)).toBe("Circulating");
  });
  it("preserves bilingual Arabic and English printer fields", () => {
    const parsed = noteSchema.parse({
      ...valid,
      printer: "شركة توماس دي لا رو",
      printer_en: "Thomas De La Rue",
    });
    expect(parsed.printer).toBe("شركة توماس دي لا رو");
    expect(parsed.printer_en).toBe("Thomas De La Rue");
  });
  it("sorts country banknotes ascending by Pick ID numerically", () => {
    const sorted = sortNotesByPickId([
      { pick_id: "10a", year_released: 1982, q_id: "ARE-1982-10-10a" },
      { pick_id: "2", year_released: 1973, q_id: "ARE-1973-5-2" },
      { pick_id: "1b", year_released: 1973, q_id: "ARE-1973-1-1b" },
      { pick_id: "1a", year_released: 1973, q_id: "ARE-1973-1-1a" },
      { pick_id: "10", year_released: 1982, q_id: "ARE-1982-10-10" },
    ]);
    expect(sorted.map((n) => n.pick_id)).toEqual(["1a", "1b", "2", "10", "10a"]);
  });
});

import { matchesNoteFilters, emptyNoteFilters } from "@/lib/qurtapedia";
describe("Encyclopedia list filters", () => {
  const note = {
    q_id: "ARE-1973-5-2a",
    name_ar: "خمسة دراهم",
    name_en: "Five Dirhams",
    pick_id: "2a",
    tags: "",
    denomination: "5",
    year_released: 1973,
  } as Parameters<typeof matchesNoteFilters>[0];
  it("a lone 'from' year matches that exact year only", () => {
    expect(matchesNoteFilters(note, { ...emptyNoteFilters, yearFrom: "1973" })).toBe(true);
    expect(matchesNoteFilters(note, { ...emptyNoteFilters, yearFrom: "1970" })).toBe(false);
  });
  it("'from' with 'to' is an inclusive range", () => {
    expect(matchesNoteFilters(note, { ...emptyNoteFilters, yearFrom: "1970", yearTo: "1985" })).toBe(true);
    expect(matchesNoteFilters(note, { ...emptyNoteFilters, yearFrom: "1973", yearTo: "1973" })).toBe(true);
    expect(matchesNoteFilters(note, { ...emptyNoteFilters, yearFrom: "1974", yearTo: "1985" })).toBe(false);
  });
  it("searches by value", () => {
    expect(matchesNoteFilters(note, { ...emptyNoteFilters, denomination: "5" })).toBe(true);
    expect(matchesNoteFilters(note, { ...emptyNoteFilters, denomination: "5.0" })).toBe(true);
    expect(matchesNoteFilters(note, { ...emptyNoteFilters, denomination: "50" })).toBe(false);
  });
});


describe("Admin encyclopedia sorting", () => {
  it("orders Q-ID by country, year, numeric denomination then natural Pick ID", () => {
    const expected = ["ARE-1973-1-1a", "ARE-1973-5-2a", "ARE-1973-10-3a", "ARE-1973-50-4a", "ARE-1973-100-5a", "ARE-1976-1000-6a", "BHR-1964-100-1a"];
    expect([...expected].reverse().sort(compareQId)).toEqual(expected);
    expect(["ARE-1973-0.5-10a", "ARE-1973-0.25-2a", "ARE-1973-0.5-2a"].sort(compareQId))
      .toEqual(["ARE-1973-0.25-2a", "ARE-1973-0.5-2a", "ARE-1973-0.5-10a"]);
    expect(compareQId("ARE-SPECIAL-2", "ARE-SPECIAL-10")).toBeLessThan(0);
  });
  it("sorts every data column in either direction without changing records", () => {
    const a = { id: 1, q_id: "ARE-1973-5-2a", denomination: "5", pick_id: "2a", year_released: 1973, published: false } as Banknote;
    const b = { id: 2, q_id: "BHR-1980-10-10a", denomination: "10", pick_id: "10a", year_released: 1980, published: true } as Banknote;
    for (const key of ["q_id", "country", "denomination", "pick_id", "year_released", "published"] as const) {
      const compare = (x: Banknote, y: Banknote) => compareAdminNotes(x, y, key, n => n.id === 1 ? "A" : "B");
      expect([b, a].sort(compare).map(n => n.id)).toEqual([1, 2]);
      expect([a, b].sort((x, y) => -compare(x, y)).map(n => n.id)).toEqual([2, 1]);
    }
    expect(noteAdminSort("unknown")).toBe("q_id");
  });
  it("selects the circulating default using the managed إصدار للتداول headline", () => {
    for (const name_ar of ["إصدار للتداول", "اصدار للتداول", "للتداول"]) {
      expect(issueTypeOptions([{ name_ar, name_en: "Circulating issue" }], DEFAULT_ISSUE_TYPE, "ar"))
        .toEqual([{ value: DEFAULT_ISSUE_TYPE, label: name_ar }]);
    }
  });
});
