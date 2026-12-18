/** Detect visible content without browser APIs, including empty rich-text fields. */
export function hasDisplayContent(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "string") return false;
  return value
    .replace(/<!--[^]*?-->/g, "")
    .replace(/<(script|style)\b[^>]*>[^]*?<\/\1\s*>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:nbsp|#0*160|#x0*a0|#0*32|#x0*20);/gi, " ")
    .replace(/[\s\u200b-\u200f\u2060\ufeff]/g, "")
    .length > 0;
}