import { createServerFn } from "@tanstack/react-start";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { souqSchema } from "./souq";
import { conditionIconKeys } from "./condition-guide";
import { recordVisit } from "./souq-visits.server";
async function readMarket(client: SupabaseClient<Database>, admin = false) {
  const itemsQuery = client
    .from("souq_items")
    .select(
      "id,qurtapedia_id,order_code,headline_id,grade_id,condition_ids,prefix,serial,serial_color,front_face,back_face,additional_images,description_ar,description_en,unit_price,discount,discount_type,discount_start,discount_end,stock,sold,published,featured,is_demo,created_at,updated_at,deleted_at",
    )
    .is("deleted_at", null)
    .order("id");
  const items = [];
  for (let offset = 0; ; offset += 1000) {
    const r = await (admin ? itemsQuery : itemsQuery.eq("published", true)).range(
      offset,
      offset + 999,
    );
    if (r.error) throw new Error(r.error.message);
    items.push(...r.data);
    if (r.data.length < 1000) break;
  }
  const [h, g, c] = await Promise.all([
    client.from("souq_headlines").select("*").is("deleted_at", null).order("id"),
    client.from("souq_grades").select("*").is("deleted_at", null).order("id"),
    client.from("souq_conditions").select("*").is("deleted_at", null).order("id"),
  ]);
  if (h.error || g.error || c.error) throw new Error("تعذر قراءة قوائم السوق");
  return { items, headlines: h.data, grades: g.data, conditions: c.data };
}
export const getPublicSouq = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"],
    key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("الاتصال غير متاح");
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  return readMarket(client);
});
export const getAdminSouq = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("غير مصرح / Forbidden");
    const market = await readMarket(context.supabase, true);
    const p = await context.supabase.from("souq_private").select("*");
    if (p.error) throw new Error(p.error.message);
    return { ...market, privateDetails: p.data };
  });
export const getSouqAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) return { admin: false, views: [] };
    const r = await context.supabase.from("souq_private").select("item_id,views_count");
    if (r.error) throw new Error(r.error.message);
    return { admin: true, views: r.data };
  });
export const saveSouqItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => souqSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { purchase_price, ...item } = data;
    const r = await context.supabase.rpc("save_souq_item", {
      p_data: item,
      ...(purchase_price !== null ? { p_cost: purchase_price } : {}),
    });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const archiveSouqItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.number().int().positive().parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("souq_items")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data)
      .select("id")
      .single();
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const saveSouqLookup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        table: z.enum(["souq_headlines", "souq_grades", "souq_conditions"]),
        id: z.number().int().positive().optional(),
        name_ar: z.string().trim().min(1).max(150),
        name_en: z.string().trim().min(1).max(150),
        code: z.string().trim().max(20).default(""),
        pmg_scale: z.string().trim().max(150).default(""),
        qurtas_scale: z.string().trim().max(150).default(""),
        summary_ar: z.string().trim().max(2000).default(""),
        summary_en: z.string().trim().max(2000).default(""),
        detail_desc_ar: z.string().trim().max(5000).default(""),
        detail_desc_en: z.string().trim().max(5000).default(""),
        icon: z.enum(conditionIconKeys).default("folds"),
      })
      .refine(
        (v) => v.table !== "souq_grades" || Boolean(v.code),
        "رمز الدرجة مطلوب / Grade code required",
      )
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const {
      table,
      id,
      name_ar,
      name_en,
      code,
      pmg_scale,
      qurtas_scale,
      summary_ar,
      summary_en,
      detail_desc_ar,
      detail_desc_en,
      icon,
    } = data;
    const r =
      table === "souq_headlines"
        ? id
          ? await context.supabase
              .from("souq_headlines")
              .update({ name_ar, name_en })
              .eq("id", id)
              .select("id")
              .single()
          : await context.supabase
              .from("souq_headlines")
              .insert({ name_ar, name_en })
              .select("id")
              .single()
        : table === "souq_grades"
          ? id
            ? await context.supabase
                .from("souq_grades")
                .update({ name_ar, name_en, code, pmg_scale, qurtas_scale, summary_ar, summary_en })
                .eq("id", id)
                .select("id")
                .single()
            : await context.supabase
                .from("souq_grades")
                .insert({ name_ar, name_en, code, pmg_scale, qurtas_scale, summary_ar, summary_en })
                .select("id")
                .single()
          : id
            ? await context.supabase
                .from("souq_conditions")
                .update({ name_ar, name_en, icon, detail_desc_ar, detail_desc_en })
                .eq("id", id)
                .select("id")
                .single()
            : await context.supabase
                .from("souq_conditions")
                .insert({ name_ar, name_en, icon, detail_desc_ar, detail_desc_en })
                .select("id")
                .single();
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const archiveSouqLookup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        table: z.enum(["souq_headlines", "souq_grades", "souq_conditions"]),
        id: z.number().int().positive(),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from(data.table)
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id)
      .select("id")
      .single();
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });

/** Public: the server identifies the visitor itself, so the browser sends only the item. */
export const recordSouqVisitFn = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) => z.number().int().positive().parse(v))
  .handler(async ({ data }) => {
    await recordVisit(data);
    return { ok: true };
  });
