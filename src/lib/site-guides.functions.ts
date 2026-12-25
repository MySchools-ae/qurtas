import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { sanitizePolicy } from "./site-policies";
import { guideSchema, guideSlug } from "./site-guides";

const COLUMNS =
  "slug,title_ar,title_en,description_ar,description_en,example_ar,example_en,example_visible,notice_ar,notice_en,notice_visible,revision,updated_at";

export const getSiteGuide = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ slug: guideSlug }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("تعذر الاتصال / Connection unavailable");
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
            headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const result = await client.from("site_guides").select(COLUMNS).eq("slug", data.slug).single();
    if (result.error) throw new Error("تعذر تحميل الصفحة / Page unavailable");
    return {
      ...result.data,
      example_ar: sanitizePolicy(result.data.example_ar),
      example_en: sanitizePolicy(result.data.example_en),
      notice_ar: sanitizePolicy(result.data.notice_ar),
      notice_en: sanitizePolicy(result.data.notice_en),
    };
  });

export const getAdminGuides = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("غير مصرح / Forbidden");
    const result = await context.supabase.from("site_guides").select(COLUMNS).order("slug");
    if (result.error) throw new Error("تعذر تحميل الأدلة / Guides unavailable");
    return result.data;
  });

export const saveSiteGuide = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => guideSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("غير مصرح / Forbidden");
    const { slug, revision, ...patch } = data;
    const result = await context.supabase
      .from("site_guides")
      .update({
        ...patch,
        example_ar: sanitizePolicy(data.example_ar),
        example_en: sanitizePolicy(data.example_en),
        notice_ar: sanitizePolicy(data.notice_ar),
        notice_en: sanitizePolicy(data.notice_en),
      })
      .eq("slug", slug)
      .eq("revision", revision)
      .select(COLUMNS)
      .maybeSingle();
    if (result.error) throw new Error("تعذر حفظ الصفحة / Could not save the page");
    if (!result.data)
      throw new Error(
        "تغيّر المحتوى من مسؤول آخر؛ أعد تحميله قبل الحفظ / Content changed; reload before saving",
      );
    return result.data;
  });
