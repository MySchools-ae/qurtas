import type { Database } from "@/integrations/supabase/types";

export type SiteMedia = Database["public"]["Tables"]["site_media"]["Row"];
export type MediaKind = "image" | "audio";

export const SITE_MEDIA_BUCKET = "site-media";
export const SITE_MEDIA_MAX_BYTES = 20 * 1024 * 1024;

/** Identity slots: fixed places in the site that always point at one library file. */
export const IDENTITY_SLOTS = [
  {
    slot: "logo",
    nameAr: "شعار الموقع",
    nameEn: "Site logo",
    hintAr: "يظهر أعلى جميع الصفحات وفي صفحة الدخول ولوحة الإدارة.",
    hintEn: "Shown at the top of every page, on the sign-in page and in the admin panel.",
  },
  {
    slot: "favicon",
    nameAr: "أيقونة التبويب",
    nameEn: "Tab icon (favicon)",
    hintAr: "الأيقونة الصغيرة بجانب عنوان الصفحة في تبويب المتصفح. الأنسب صورة مربعة.",
    hintEn: "The small icon beside the page title in the browser tab. A square image works best.",
  },
] as const;

/** Files that belong to a country or continent: the library shows and replaces them, their form owns them. */
export function isLinkedMedia(media: Pick<SiteMedia, "source_table">): boolean {
  return media.source_table !== null;
}

export function mediaKind(contentType: string): MediaKind | null {
  if (contentType.startsWith("image/")) return "image";
  if (contentType.startsWith("audio/")) return "audio";
  return null;
}

/** Storage keys accept only plain Latin characters; the original name is kept separately for display. */
export function safeFileName(name: string): string {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf(".");
  const clean = (part: string) =>
    part
      .replace(/[^A-Za-z0-9_-]+/g, "-")
      .replace(/-{2,}/g, "-")
      .replace(/^-+|-+$/g, "");
  const base = clean(dot > 0 ? trimmed.slice(0, dot) : trimmed) || "file";
  const ext = dot > 0 ? clean(trimmed.slice(dot + 1)).toLowerCase() : "";
  return ext ? `${base}.${ext}` : base;
}

/** The link changes whenever the file is replaced, so browsers never show the previous copy. */
export function siteMediaUrl(
  baseUrl: string,
  media: Pick<SiteMedia, "bucket" | "path" | "updated_at">,
): string {
  const path = media.path.split("/").map(encodeURIComponent).join("/");
  const version = Date.parse(media.updated_at);
  return `${baseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${encodeURIComponent(media.bucket)}/${path}?v=${Number.isNaN(version) ? 0 : version}`;
}

export function findByFileName(rows: readonly SiteMedia[], name: string): SiteMedia | undefined {
  const wanted = name.trim().toLowerCase();
  return rows.find((row) => row.file_name.toLowerCase() === wanted);
}

export function formatBytes(size: number): string {
  if (size <= 0) return "—";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export const LIBRARY_PAGE_SIZE = 50;
export type MediaSource = "general" | "geography" | "qurtas";

/** Where a library file comes from: uploaded here, a country or continent, or a QurtaPedia or market record. */
export function mediaSource(media: Pick<SiteMedia, "source_table">): MediaSource {
  if (media.source_table === null) return "general";
  return media.source_table === "qurtapedias" || media.source_table === "souq_items"
    ? "qurtas"
    : "geography";
}

/** Banknote images pass through the masking studio in their own form, so the library only shows them. */
export function isReplaceable(media: Pick<SiteMedia, "source_table">): boolean {
  return mediaSource(media) !== "qurtas";
}

export function pageOf<T>(rows: readonly T[], page: number, size = LIBRARY_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), pages);
  const start = (current - 1) * size;
  return {
    page: current,
    pages,
    from: rows.length === 0 ? 0 : start + 1,
    to: Math.min(start + size, rows.length),
    rows: rows.slice(start, start + size),
  };
}

export type LibrarySearch = {
  tab?: "policies" | "guides";
  policy?: string;
  guide?: "membership" | "rewards";
  source?: MediaSource;
  kind?: MediaKind;
  view?: "table";
  page?: number;
};

export function parseLibrarySearch(search: Record<string, unknown>): LibrarySearch {
  const out: LibrarySearch = {};
  if (search["tab"] === "policies") out.tab = "policies";
  if (search["tab"] === "guides") out.tab = "guides";
  if (search["guide"] === "membership" || search["guide"] === "rewards") out.guide = search["guide"];
  if (
    typeof search["policy"] === "string" &&
    ["terms", "returns", "support", "privacy"].includes(search["policy"])
  )
    out.policy = search["policy"];
  const source = search["source"];
  if (source === "general" || source === "geography" || source === "qurtas") out.source = source;
  const kind = search["kind"];
  if (kind === "image" || kind === "audio") out.kind = kind;
  if (search["view"] === "table") out.view = "table";
  const page = Math.trunc(Number(search["page"]));
  if (Number.isFinite(page) && page > 1) out.page = page;
  return out;
}
