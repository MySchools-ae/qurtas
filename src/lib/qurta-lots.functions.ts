import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { lotSchema } from "./qurta-lots";
import { readLots } from "./qurta-lots.server";
const listSchema = z.object({
  page: z.number().int().positive().optional(),
  ids: z.array(z.number().int().positive()).max(100).optional(),
  note: z.number().int().positive().optional(),
});
export const getPublicLots = createServerFn({ method: "GET" })
  .inputValidator((v: unknown) => listSchema.parse(v))
  .handler(async ({ data }) => {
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
    return readLots(client, data);
  });
export const getAdminLots = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => listSchema.parse(v))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("غير مصرح");
    const result = await readLots(context.supabase, data, true);
    const [total, visible, coins, sales] = await Promise.all([
      context.supabase
        .from("qurta_lots")
        .select("id", { count: "exact", head: true })
        .is("deleted_at", null),
      context.supabase
        .from("qurta_lot_catalog")
        .select("id", { count: "exact", head: true })
        .is("deleted_at", null)
        .eq("published", true)
        .gte("available_count", 2)
        .gt("stock", 0),
      context.supabase
        .from("qurta_lot_items")
        .select("item_id,qurta_lots!inner(deleted_at)", { count: "exact", head: true })
        .is("qurta_lots.deleted_at", null),
      context.supabase
        .from("qurta_lot_sales")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(30),
    ]);
    if (total.error || visible.error || coins.error || sales.error)
      throw new Error("تعذر قراءة المجموعات");
    return {
      ...result,
      stats: { total: total.count ?? 0, visible: visible.count ?? 0, coins: coins.count ?? 0 },
      sales: sales.data,
    };
  });
export const saveLot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => lotSchema.parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("save_qurta_lot", { p_data: data });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const archiveLot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.number().int().positive().parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("archive_qurta_lot", { p_id: data });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });
export const sellLot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        id: z.number().int().positive(),
        quantity: z.number().int().min(1).max(1000),
        buyer: z.string().trim().max(50),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("sell_qurta_lot", {
      p_id: data.id,
      p_quantity: data.quantity,
      p_buyer: data.buyer,
    });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const cancelLotSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.number().int().positive().parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("cancel_qurta_lot_sale", { p_id: data });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

/** Public purchase requests validate all current quantities and prices without reserving stock. */
export const verifyCart = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) =>
    z
      .array(
        z.object({
          id: z
            .number()
            .int()
            .refine((n) => n !== 0),
          quantity: z.number().int().min(1).max(1000),
        }),
      )
      .min(1)
      .max(100)
      .refine((e) => new Set(e.map((x) => x.id)).size === e.length)
      .parse(v),
  )
  .handler(async ({ data }) => {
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
    const { verifyLotCart } = await import("./qurta-lots.server");
    return verifyLotCart(client, data);
  });
