import { describe, expect, it } from "vitest";
import {
  findByFileName,
  isLinkedMedia,
  isReplaceable,
  mediaSource,
  pageOf,
  parseLibrarySearch,
  mediaKind,
  safeFileName,
  siteMediaUrl,
  type SiteMedia,
} from "@/lib/site-media";

const row = (over: Partial<SiteMedia>): SiteMedia => ({
  id: "1",
  slot: null,
  file_name: "logo.png",
  kind: "image",
  path: "logo.png",
  bucket: "site-media",
  source_table: null,
  source_id: null,
  source_field: null,
  content_type: "image/png",
  size: 10,
  created_at: "2026-12-14T10:00:00.000Z",
  updated_at: "2026-12-14T10:00:00.000Z",
  ...over,
});

describe("site media library", () => {
  it("accepts only images and audio", () => {
    expect(mediaKind("image/png")).toBe("image");
    expect(mediaKind("audio/mpeg")).toBe("audio");
    expect(mediaKind("application/pdf")).toBeNull();
  });

  it("gives a replaced file a new link while its name and place stay the same", () => {
    const before = siteMediaUrl("https://x.test/", row({}));
    const after = siteMediaUrl("https://x.test/", row({ updated_at: "2026-12-15T10:00:00.000Z" }));
    expect(before).toBe(
      `https://x.test/storage/v1/object/public/site-media/logo.png?v=${Date.parse("2026-12-14T10:00:00.000Z")}`,
    );
    expect(after.split("?")[0]).toBe(before.split("?")[0]);
    expect(after).not.toBe(before);
  });

  it("links a country file in its own storage place and marks it as linked", () => {
    const flag = row({
      file_name: "Libya-Flag",
      bucket: "geography-media",
      path: "abc.png",
      source_table: "countries",
      source_id: 34,
      source_field: "flag_image",
    });
    expect(siteMediaUrl("https://x.test", flag).split("?")[0]).toBe(
      "https://x.test/storage/v1/object/public/geography-media/abc.png",
    );
    expect(isLinkedMedia(flag)).toBe(true);
    expect(isLinkedMedia(row({}))).toBe(false);
  });

  it("finds an earlier upload by its name regardless of letter case", () => {
    const rows = [
      row({ id: "a", file_name: "Logo.PNG" }),
      row({ id: "b", file_name: "anthem.mp3" }),
    ];
    expect(findByFileName(rows, " logo.png ")?.id).toBe("a");
    expect(findByFileName(rows, "other.png")).toBeUndefined();
  });

  it("builds a storage-safe name and keeps the extension", () => {
    expect(safeFileName("My Logo (final).PNG")).toBe("My-Logo-final.png");
    expect(safeFileName("شعار.png")).toBe("file.png");
    expect(safeFileName("anthem")).toBe("anthem");
  });

  it("groups QurtaPedia and market images as Qurtas files that the library only shows", () => {
    expect(mediaSource(row({ source_table: "qurtapedias" }))).toBe("qurtas");
    expect(mediaSource(row({ source_table: "souq_items" }))).toBe("qurtas");
    expect(mediaSource(row({ source_table: "countries" }))).toBe("geography");
    expect(mediaSource(row({}))).toBe("general");
    expect(isReplaceable(row({ source_table: "souq_items" }))).toBe(false);
    expect(isReplaceable(row({ source_table: "countries" }))).toBe(true);
  });

  it("shows 50 files per page", () => {
    const all = Array.from({ length: 120 }, (_, i) => i);
    const first = pageOf(all, 1);
    expect(first.rows).toHaveLength(50);
    expect([first.from, first.to, first.pages]).toEqual([1, 50, 3]);
    const last = pageOf(all, 3);
    expect(last.rows).toHaveLength(20);
    expect([last.from, last.to]).toEqual([101, 120]);
    expect(pageOf(all, 99).page).toBe(3);
    expect(pageOf([], 1)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0 });
  });

  it("reads the library view from the link and ignores unknown values", () => {
    expect(parseLibrarySearch({ source: "qurtas", view: "table", page: "2" })).toEqual({
      source: "qurtas",
      view: "table",
      page: 2,
    });
    expect(parseLibrarySearch({ source: "x", kind: "video", view: "grid", page: 1 })).toEqual({});
  });
});
