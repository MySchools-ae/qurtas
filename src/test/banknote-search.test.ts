import { describe, expect, it } from "vitest";
import { banknoteMatchesCode } from "@/lib/banknote-search";

const notes = ["ARE-1973-1-1a", "ARE-1973-5-2a", "ARE-1982-1-3a", "SAU-1973-1-1a"];
const matches = (search: string) => notes.filter((q_id) => banknoteMatchesCode({ q_id }, search));

describe("Progressive encyclopedia code search", () => {
  it("narrows by country, year, denomination, then Pick", () => {
    expect(matches("ARE")).toEqual(notes.slice(0, 3));
    expect(matches("ARE-1973")).toEqual(notes.slice(0, 2));
    expect(matches("ARE-1973-1")).toEqual([notes[0]]);
    expect(matches("ARE-1973-1-1a")).toEqual([notes[0]]);
  });
  it("accepts spaces, lowercase, and Arabic digits", () => {
    expect(matches(" are ١٩٧٣ ١ 1a ")).toEqual([notes[0]]);
    expect(matches("ARE-۱۹۷۳-۱")).toEqual([notes[0]]);
  });
  it("restores all options on clearing and rejects nonmatching codes", () => {
    expect(matches("")).toEqual(notes);
    expect(matches("ARE-2000")).toEqual([]);
  });
});
