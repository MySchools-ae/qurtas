import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
export type Banknote = Tables<"qurtapedias">;
export type NoteImage = { url: string; thumbnail: string; label_ar: string; label_en: string };
export function buildQId(code: string, year: string, value: string, pick: string) {
  return [code.trim().toUpperCase(), year.trim(), value.trim(), pick.trim()].join("-");
}
export function noteImages(value: unknown): NoteImage[] {
  return (
    z
      .array(
        z.object({
          url: z.string(),
          thumbnail: z.string().default(""),
          label_ar: z.string().default(""),
          label_en: z.string().default(""),
        }),
      )
      .safeParse(value).data ?? []
  );
}
export function videoEmbed(provider: string, url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    if (
      provider === "YouTube" &&
      ["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(u.hostname)
    ) {
      const id =
        u.hostname === "youtu.be"
          ? u.pathname.slice(1)
          : u.searchParams.get("v") || u.pathname.split("/").at(-1);
      return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (
      provider === "Vimeo" &&
      ["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(u.hostname)
    ) {
      const id = u.pathname.split("/").at(-1);
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}
const optionalText = z.string().max(50000).nullable().default(null);
const mediaUrl = z.string().url().startsWith("https://").or(z.literal("")).nullable().default(null);
export const noteSchema = z
  .object({
    id: z.number().int().positive().optional(),
    q_id: z.string().trim().min(1).max(255),
    pick_id: z.string().trim().min(1).max(100),
    country_id: z.number().int().positive(),
    country_code: z.string().regex(/^[A-Z]{3}$/),
    year_released: z.number().int().min(1000).max(9999),
    denomination: z.string().trim().min(1).max(100),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .regex(/^[\p{L}\p{N}_-]+$/u),
    name_ar: optionalText,
    name_en: optionalText,
    unit_ar: optionalText,
    unit_en: optionalText,
    date_released: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .default(null),
    material_ar: optionalText,
    material_en: optionalText,
    dimensions: optionalText,
    printer: optionalText,
    issue_type: optionalText,
    signatures_ar: optionalText,
    signatures_en: optionalText,
    front_info_ar: optionalText,
    front_info_en: optionalText,
    back_info_ar: optionalText,
    back_info_en: optionalText,
    watermark_ar: optionalText,
    watermark_en: optionalText,
    description_ar: optionalText,
    description_en: optionalText,
    front_face: mediaUrl,
    back_face: mediaUrl,
    additional_images: z.array(
      z.object({
        url: z.string().url().startsWith("https://"),
        thumbnail: z.string().url().startsWith("https://").or(z.literal("")),
        label_ar: z.string().max(200),
        label_en: z.string().max(200),
      }),
    ),
    video_provider: z.enum(["", "YouTube", "Vimeo"]).nullable().default(null),
    video_link: mediaUrl,
    pdf_specification: mediaUrl,
    tags: z.string().max(500),
    meta_title: optionalText,
    meta_description: optionalText,
    meta_img: mediaUrl,
    published: z.boolean(),
    featured: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.video_link && !videoEmbed(v.video_provider || "", v.video_link))
      ctx.addIssue({
        code: "custom",
        path: ["video_link"],
        message: "رابط الفيديو غير صالح / Invalid video link",
      });
  });
export type NoteInput = z.infer<typeof noteSchema>;
