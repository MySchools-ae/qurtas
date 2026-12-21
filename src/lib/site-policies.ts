import { z } from "zod";
import sanitizeHtml from "sanitize-html";
import type { Database } from "@/integrations/supabase/types";

export const policySlug = z.enum(["terms", "returns", "support", "privacy"]);
export type SitePolicy = Database["public"]["Tables"]["site_policies"]["Row"];
export const policySchema = z.object({
  slug: policySlug,
  title_ar: z.string().trim().min(1).max(160),
  title_en: z.string().trim().min(1).max(160),
  description_ar: z.string().trim().max(1000),
  description_en: z.string().trim().max(1000),
  body_ar: z.string().max(60000),
  body_en: z.string().max(60000),
  revision: z.number().int().positive(),
});
export function sanitizePolicy(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "s",
      "u",
      "span",
      "h2",
      "h3",
      "ul",
      "ol",
      "li",
      "blockquote",
      "a",
      "img",
      "hr",
    ],
    allowedAttributes: {
      "*": ["style"],
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
    },
    allowedSchemes: ["https", "http", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    allowedStyles: {
      "*": {
        color: [/^#[0-9a-f]{6}$/i, /^rgb\(\d{1,3},\s*\d{1,3},\s*\d{1,3}\)$/],
        "font-size": [/^(12|14|16|18|20|24|28|32|36|48)px$/],
        "font-weight": [/^(300|400|500|600|700)$/],
        "text-align": [/^(left|center|right)$/],
      },
      img: {
        width: [/^(25|50|75|100)%$/],
        "margin-left": [/^(auto|0)$/],
        "margin-right": [/^(auto|0)$/],
      },
    },
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer" },
      }),
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
    },
  });
}
export function policyDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
}
export function policyChanged(draft: SitePolicy, saved: SitePolicy): boolean {
  return ["title_ar", "title_en", "description_ar", "description_en", "body_ar", "body_en"].some(
    (key) => draft[key as keyof SitePolicy] !== saved[key as keyof SitePolicy],
  );
}

export function policyTranslationInput(policy: SitePolicy, target: "ar" | "en"): string {
  const escape = (value: string) =>
    value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const title = target === "ar" ? policy.title_en : policy.title_ar;
  const introduction = target === "ar" ? policy.description_en : policy.description_ar;
  const body = target === "ar" ? policy.body_en : policy.body_ar;
  return `<h2>${escape(title)}</h2><p>${escape(introduction)}</p>${body}`;
}
