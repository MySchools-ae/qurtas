import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cartQuantity, salePrice } from "./souq";
import { round2 } from "./checkout";
import { readLots } from "./qurta-lots.server";
import { expireStaleOrders } from "./orders.server";
import { lotSummary, cartStockFits } from "./qurta-lots";

const couponSchema = z.object({
  code: z.string(),
  discount_type: z.enum(["percent", "amount"]),
  value: z.coerce.number(),
  expires_on: z.string().nullable(),
  usage_rule: z.enum(["once", "no_excess"]).catch("once"),
});
const infoSchema = z
  .object({
    approved: z.boolean(),
    points: z.coerce.number(),
    wallet: z.coerce.number(),
    coupons: z.array(couponSchema),
  })
  .nullable();

/** Balances and usable coupons of the signed-in member, for the cart. */
export const getCheckoutInfo = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await expireStaleOrders();
    const r = await context.supabase.rpc("my_checkout_info");
    if (r.error) throw new Error(r.error.message);
    return infoSchema.parse(r.data);
  });

const orderSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    ref: z.string(),
    subtotal: z.coerce.number(),
    coupon_code: z.string(),
    coupon_discount: z.coerce.number(),
    points_used: z.coerce.number(),
    wallet_used: z.coerce.number(),
    net_due: z.coerce.number(),
  }),
  z.object({ ok: z.literal(false), reason: z.string() }),
]);
export type CheckoutResult = z.infer<typeof orderSchema>;

/**
 * Applies a coupon, Q-Points and Q-Account balance to a cart. The subtotal is priced here from
 * current inventory, never taken from the browser, and the deduction runs in one database step.
 */
export const checkoutCart = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        entries: z
          .array(z.object({ id: z.number().int().refine(n => n !== 0), quantity: z.number().int().min(1).max(1000) }))
          .min(1)
          .max(100).refine(entries => new Set(entries.map(e => e.id)).size === entries.length),
        points: z.number().min(0).max(100_000_000),
        wallet: z.number().min(0).max(100_000_000),
        coupon: z.string().trim().max(30),
      })
      .parse(v),
  )
  .handler(async ({ data, context }): Promise<CheckoutResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const lotIds = data.entries.filter(e => e.id < 0).map(e => -e.id);
    const lots = await readLots(context.supabase, { ids: lotIds });
    if (lots.lots.length !== lotIds.length) return { ok: false, reason: "empty" };
    const itemIds = [...data.entries.filter(e => e.id > 0).map(e => e.id), ...lots.links.map(l => l.item_id)];
    const found = await context.supabase
      .from("souq_items")
      .select(
        "*",
      )
      .in(
        "id",
        itemIds,
      );
    if (found.error) throw new Error("Could not read the market");
    const notes = await context.supabase.from("qurtapedias").select("id").eq("published",true).is("deleted_at",null).in("id",found.data.map(i=>i.qurtapedia_id));
    if (notes.error) return { ok: false, reason: "failed" };
    const validItems = found.data.filter(i => notes.data.some(n => n.id === i.qurtapedia_id));
    const stockRequests: { id: number; units: number }[] = [];
    const lines = data.entries.flatMap((entry) => {
      if (entry.id < 0) {
        const lot = lots.lots.find(l => l.id === -entry.id);
        if (!lot) return [];
        const summary = lotSummary(lot, lots.links, validItems);
        if (!summary.visible || summary.stock < entry.quantity) return [];
        stockRequests.push(...summary.rows.map(r => ({ id: r.item.id, units: r.units * entry.quantity })));
        return [{ id: entry.id, order_code: `${lot.name_ar} / ${lot.name_en}`, quantity: entry.quantity, total: round2(summary.price * entry.quantity), contents: summary.rows.map(r => ({ id: r.item.id, quantity: r.units })) }];
      }
      const item = validItems.find((i) => i.id === entry.id);
      const quantity = item ? cartQuantity(item, entry.quantity) : 0;
      if (quantity !== entry.quantity) return [];
      if (item) stockRequests.push({ id: item.id, units: quantity });
      return item && quantity > 0
        ? [{ id: item.id, order_code: item.order_code, quantity, total: round2(salePrice(item) * quantity) }]
        : [];
    });
    if (lines.length !== data.entries.length || !cartStockFits(stockRequests, validItems)) return { ok: false, reason: "empty" };
    const subtotal = round2(lines.reduce((sum, l) => sum + l.total, 0));
    const r = await supabaseAdmin.rpc("member_checkout", {
      p_member: context.userId,
      p_items: lines,
      p_subtotal: subtotal,
      p_points: data.points,
      p_wallet: data.wallet,
      p_coupon: data.coupon,
    });
    if (r.error) {
      console.error("checkoutCart failed:", r.error.message);
      return { ok: false, reason: "failed" };
    }
    return orderSchema.parse(r.data);
  });

const creditSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), balance: z.coerce.number(), full_name: z.string(), member_no: z.string() }),
  z.object({ ok: z.literal(false), reason: z.string() }),
]);
/** Adds a reward or a deposit by membership number; a negative amount corrects a balance. The database checks the admin role. */
export const creditMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        member_no: z.string().trim().regex(/^[A-Za-z0-9-]{3,20}$/),
        account: z.enum(["points", "wallet"]),
        amount: z.number().min(-1_000_000).max(1_000_000).refine((n) => n !== 0),
        note: z.string().trim().max(300),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("admin_credit_member", {
      p_member_no: data.member_no,
      p_account: data.account,
      p_amount: data.amount,
      p_note: data.note,
    });
    if (r.error) throw new Error(r.error.message);
    return creditSchema.parse(r.data);
  });

/** Coupons, discount orders and recent balance movements; row-level security limits them to administrators. */
export const getAdminRewards = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!role.data) throw new Error("Forbidden");
    await expireStaleOrders();
    const [coupons, orders, ledger] = await Promise.all([
      context.supabase
        .from("coupons")
        .select("id,code,discount_type,value,usage_rule,for_all,starts_on,expires_on,active,note,coupon_members(profiles(member_no))")
        .order("id", { ascending: false })
        .limit(200),
      context.supabase
        .from("member_orders")
        .select(
          "id,subtotal,coupon_code,coupon_discount,points_used,wallet_used,net_due,status,created_at,confirmed_at,cancel_reason,profiles(member_no,full_name)",
        )
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(50),
      context.supabase
        .from("member_ledger")
        .select("id,account,amount,kind,note,created_at,profiles(member_no,full_name)")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(50),
    ]);
    if (coupons.error || orders.error || ledger.error) throw new Error("Could not read rewards");
    return {
      coupons: coupons.data.map(({ coupon_members, ...c }) => ({
        ...c,
        member_nos: coupon_members.map((m) => m.profiles.member_no),
      })),
      orders: orders.data,
      ledger: ledger.data,
    };
  });

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const saveSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), id: z.coerce.number() }),
  z.object({ ok: z.literal(false), reason: z.string(), unknown: z.array(z.string()).optional() }),
]);
export const saveCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        id: z.number().int().positive().nullable(),
        code: z.string().trim().max(30),
        discount_type: z.enum(["percent", "amount"]),
        value: z.number().positive().max(1_000_000),
        for_all: z.boolean(),
        member_nos: z.string().max(5000),
        starts_on: isoDate,
        expires_on: isoDate,
        active: z.boolean(),
        note: z.string().trim().max(300),
        usage_rule: z.enum(["once", "no_excess"]),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("admin_save_coupon", {
      // The generated types mark optional SQL arguments as required; null means "new coupon" or "no date".
      p_id: data.id as number,
      p_code: data.code,
      p_type: data.discount_type,
      p_value: data.value,
      p_for_all: data.for_all,
      p_member_nos: data.member_nos,
      p_starts: data.starts_on as string,
      p_expires: data.expires_on as string,
      p_active: data.active,
      p_note: data.note,
      p_rule: data.usage_rule,
    });
    if (r.error) throw new Error(r.error.message);
    return saveSchema.parse(r.data);
  });

export const deleteCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.number().int().positive() }).parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from("coupons").delete().eq("id", data.id).select("id");
    if (r.error || !r.data.length) throw new Error("Could not delete the coupon");
    return { ok: true };
  });

/** Cancelling an order returns its Q-Points and Q-Account amounts and frees its coupon. */
export const cancelOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.number().int().positive() }).parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("admin_cancel_order", { p_order: data.id });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

/** Marks the sale as completed, so the order is no longer cancelled automatically. The database checks the admin role. */
export const confirmOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.number().int().positive() }).parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("admin_confirm_order", { p_order: data.id });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

const withdrawSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), reason: z.string() }),
]);
/** A member withdraws their own unconfirmed request; the database checks ownership and returns the coupon and balances. */
export const withdrawMyOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.number().int().positive() }).parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("member_cancel_order", { p_order: data.id });
    if (r.error) throw new Error(r.error.message);
    return withdrawSchema.parse(r.data);
  });
