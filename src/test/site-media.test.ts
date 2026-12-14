import { describe, expect, it } from "vitest";
import {
  findByFileName,
  isLinkedMedia,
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
});
