import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ADMIN_MEMBER_SORTS, canChangeAccountAccess, inviteRedirectUrl } from "./membership";
import { hasPhone } from "./dial-codes";
import { loginOutcome, publicOutcome, type LoginOutcome } from "./login-attempts";
import { classifyLoginFailure, findLoginProfile, recordLoginFailure } from "./login-attempts.server";
import { publicClient } from "./supabase-public.server";
import { expireStaleOrders } from "./orders.server";

const requiredPhone = z.string().trim().max(30).refine(hasPhone);
import { getRequest } from "@tanstack/react-start/server";

const TIER_COLUMNS =
  "level,code,color,name_ar,name_en,spend_threshold,years_with_purchases,years_without_purchases,listing_fee_percent,free_listings,points_rate_year1,points_rate_year2,points_rate_later,points_min_order";
const SECTION_COLUMNS = "key,name_ar,name_en,enabled";
const totalsSchema = z.object({
  total_spend: z.coerce.number(),
  points: z.coerce.number(),
  wallet: z.coerce.number(),
  purchases: z.coerce.number(),
});
const memberRowSchema = z.object({
  id: z.string(),
  member_no: z.string(),
  email: z.string(),
  full_name: z.string(),
  phone: z.string(),
  interests: z.string(),
  tier_level: z.number(),
  joined_at: z.string(),
  last_activity_at: z.string(),
  archived_at: z.string().nullable(),
  disabled_at: z.string().nullable(),
  approved_at: z.string().nullable(),
  last_seen_at: z.string().nullable().optional(),
  invited_at: z.string().nullable().optional(),
  is_current: z.boolean(),
  email_verified: z.boolean(),
  email_confirmed_at: z.string().nullable().optional(),
  wallet: z.coerce.number(),
  coupon_total: z.coerce.number(),
  total_spend: z.coerce.number(),
  points: z.coerce.number(),
  purchases: z.coerce.number(),
});
const couponSchema = z.object({
  code: z.string(),
  discount_type: z.enum(["percent", "amount"]),
  value: z.coerce.number(),
  expires_on: z.string().nullable(),
  usage_rule: z.enum(["once", "no_excess"]).catch("once"),
});
const membersSchema = z.object({ total: z.coerce.number(), rows: z.array(memberRowSchema), counts: z.object({ members: z.number(), pending: z.number(), unconfirmed: z.number() }) });
export type AdminMember = z.infer<typeof memberRowSchema>;

export type MemberNoSignIn =
  | { ok: true; access_token: string; refresh_token: string }
  | { ok: false; reason: LoginOutcome };
/**
 * Signs a member in by membership number. The email is resolved on the server and never
 * returned on its own: a wrong number and a wrong password give the same answer, while the
 * precise reason goes only to the administrator's failed-attempts log. The password is never stored.
 */
export const signInWithMemberNo = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) =>
    z
      .object({
        member_no: z.string().trim().regex(/^[A-Za-z0-9-]{3,20}$/),
        password: z.string().min(1).max(72),
      })
      .parse(v),
  )
  .handler(async ({ data }): Promise<MemberNoSignIn> => {
    const url = process.env["SUPABASE_URL"],
      key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return { ok: false, reason: "invalid" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const profile = await findLoginProfile(supabaseAdmin, "member_no", data.member_no);
    if (!profile?.email) {
      await recordLoginFailure(supabaseAdmin, {
        identifier: data.member_no,
        method: "member_no",
        reason: "unregistered_member_no",
        member: null,
      });
      return { ok: false, reason: "invalid" };
    }
    const signed = await publicClient(url, key).auth.signInWithPassword({
      email: profile.email,
      password: data.password,
    });
    const session = signed.data.session;
    if (signed.error || !session) {
      const reason = await classifyLoginFailure(
        supabaseAdmin,
        "member_no",
        loginOutcome(signed.error),
        profile,
      );
      await recordLoginFailure(supabaseAdmin, {
        identifier: data.member_no,
        method: "member_no",
        reason,
        member: profile.id,
      });
      return { ok: false, reason: publicOutcome(reason) };
    }
    return { ok: true, access_token: session.access_token, refresh_token: session.refresh_token };
  });

/** Tiers and reward sections are public reference data. */
export const getMembershipTiers = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"],
    key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("الاتصال غير متاح");
  const client = publicClient(url, key);
  const [tiers, sections] = await Promise.all([
    client.from("membership_tiers").select(TIER_COLUMNS).order("level"),
    client.from("reward_sections").select(SECTION_COLUMNS).order("sort"),
  ]);
  if (tiers.error || sections.error) throw new Error("تعذر قراءة مستويات العضوية");
  return { tiers: tiers.data, sections: sections.data };
});

/** The signed-in member's own record; opening it counts as activity. */
const MEMBER_ORDER_COLUMNS =
  "id,subtotal,coupon_code,coupon_discount,points_used,wallet_used,net_due,status,created_at,confirmed_at,cancel_reason";

export const getMyMembership = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await expireStaleOrders();
    const totals = await context.supabase.rpc("my_membership");
    if (totals.error) throw new Error(totals.error.message);
    const [profile, tiers, sections, purchases, events, ledger, info, orders] = await Promise.all([
      context.supabase
        .from("profiles")
        .select(
          "member_no,email,full_name,phone,interests,tier_level,joined_at,tier_upgraded_at,last_activity_at,inactivity_checked_from,approved_at",
        )
        .eq("id", context.userId)
        .single(),
      context.supabase.from("membership_tiers").select(TIER_COLUMNS).order("level"),
      context.supabase.from("reward_sections").select(SECTION_COLUMNS).order("sort"),
      context.supabase
        .from("member_purchases")
        .select("id,label,amount,points_rate,points,sold_at")
        .eq("member_id", context.userId)
        .order("sold_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(30),
      context.supabase
        .from("member_events")
        .select("id,kind,from_level,to_level,created_at")
        .eq("member_id", context.userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(30),
      context.supabase
        .from("member_ledger")
        .select("id,account,amount,kind,note,created_at")
        .eq("member_id", context.userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(30),
      context.supabase.rpc("my_checkout_info"),
      context.supabase
        .from("member_orders")
        .select(MEMBER_ORDER_COLUMNS)
        .eq("member_id", context.userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(10),
    ]);
    if (profile.error || tiers.error || sections.error || purchases.error || events.error || ledger.error || orders.error)
      throw new Error("تعذر قراءة بيانات العضوية");
    return {
      profile: profile.data,
      totals: totalsSchema.parse(totals.data),
      tiers: tiers.data,
      sections: sections.data,
      purchases: purchases.data,
      events: events.data,
      ledger: ledger.data,
      orders: orders.data,
      coupons: z
        .object({ coupons: z.array(couponSchema) })
        .catch({ coupons: [] })
        .parse(info.data).coupons,
    };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        full_name: z.string().trim().min(2).max(120),
        phone: requiredPhone,
        interests: z.string().trim().max(500),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("profiles")
      .update(data)
      .eq("id", context.userId)
      .select("id")
      .single();
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const getAdminMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        search: z.string().trim().max(100),
        page: z.number().int().min(1).max(100000),
        sort: z.enum(ADMIN_MEMBER_SORTS).optional(),
        descending: z.boolean().optional(),
        group: z.enum(["members", "pending", "unconfirmed"]).optional(),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    await expireStaleOrders();
    const r = await context.supabase.rpc("admin_member_directory", {
      p_group: data.group ?? "members",
      p_search: data.search,
      p_limit: 25,
      p_offset: (data.page - 1) * 25,
      p_sort: data.sort ?? "joined_at",
      p_desc: data.descending ?? true,
    });
    if (r.error) throw new Error(r.error.message);
    return membersSchema.parse(r.data);
  });

export const setMemberTier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ member: z.string().uuid(), level: z.number().int().min(1).max(9) }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("admin_set_member_tier", {
      p_member: data.member,
      p_level: data.level,
    });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const setMemberNo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        member: z.string().uuid(),
        member_no: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9-]{3,20}$/),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("admin_set_member_no", {
      p_member: data.member,
      p_member_no: data.member_no,
    });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

const amount = z.number().min(0).max(100_000_000);
const percent = z.number().min(0).max(100);
export const saveTier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        level: z.number().int().min(1).max(9),
        name_ar: z.string().trim().min(1).max(60),
        name_en: z.string().trim().min(1).max(60),
        spend_threshold: amount.nullable(),
        years_with_purchases: z.number().min(0).max(50).nullable(),
        years_without_purchases: z.number().min(0).max(50).nullable(),
        listing_fee_percent: percent,
        free_listings: z.number().int().min(0).max(100000),
        points_rate_year1: percent,
        points_rate_year2: percent,
        points_rate_later: percent,
        points_min_order: amount,
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const { level, ...values } = data;
    // Row-level security lets only administrators update a tier.
    const r = await context.supabase
      .from("membership_tiers")
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq("level", level)
      .select("level")
      .single();
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

export const setRewardSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ key: z.string().min(1).max(40), enabled: z.boolean() }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("reward_sections")
      .update({ enabled: data.enabled })
      .eq("key", data.key)
      .select("key")
      .single();
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

type AdminContext = { supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }; userId: string };
/** Creating accounts uses the privileged client, so the caller's admin role is checked first. */
async function requireAdmin(context: AdminContext) {
  const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!role.data) throw new Error("Forbidden");
}
const exists = (message: string) => /already|registered|exists/i.test(message);
export type MemberCreateResult =
  | { ok: true; member_no: string }
  | { ok: false; reason: "exists" | "failed" };

/** An administrator adds a member directly; the account is confirmed and gets its number at once. */
export const addMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        full_name: z.string().trim().min(2).max(120),
        email: z.string().trim().toLowerCase().email().max(255),
        phone: requiredPhone,
        password: z.string().min(8).max(72),
      })
      .parse(v),
  )
  .handler(async ({ data, context }): Promise<MemberCreateResult> => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const created = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name, phone: data.phone },
    });
    if (created.error || !created.data.user) {
      const message = created.error?.message ?? "";
      if (!exists(message)) console.error("addMember failed:", message);
      return { ok: false, reason: exists(message) ? "exists" : "failed" };
    }
    const profile = await supabaseAdmin
      .from("profiles")
      .update({ approved_at: new Date().toISOString() })
      .eq("id", created.data.user.id)
      .select("member_no")
      .maybeSingle();
    return { ok: true, member_no: profile.data?.member_no ?? "" };
  });

/** Emails an invitation; the invited person sets a password from the link and becomes a member. */
export const inviteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        email: z.string().trim().toLowerCase().email().max(255),
        full_name: z.string().trim().max(120),
      })
      .parse(v),
  )
  .handler(async ({ data, context }): Promise<MemberCreateResult> => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const invited = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: inviteRedirectUrl(new URL(getRequest().url).origin),
      data: data.full_name ? { full_name: data.full_name } : {},
    });
    if (invited.error || !invited.data.user) {
      const message = invited.error?.message ?? "";
      if (!exists(message)) console.error("inviteMember failed:", message);
      return { ok: false, reason: exists(message) ? "exists" : "failed" };
    }
    const profile = await supabaseAdmin
      .from("profiles")
      .update({ approved_at: new Date().toISOString() })
      .eq("id", invited.data.user.id)
      .select("member_no")
      .maybeSingle();
    return { ok: true, member_no: profile.data?.member_no ?? "" };
  });

/** Updates both the login account and the membership profile, rolling Auth back if the profile write fails. */
export const updateMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        member: z.string().uuid(),
        member_no: z.string().trim().regex(/^[A-Za-z0-9-]{3,20}$/),
        email: z.string().trim().toLowerCase().email().max(255),
        full_name: z.string().trim().min(2).max(120),
        phone: z.string().trim().max(30),
        interests: z.string().trim().max(500),
        tier_level: z.number().int().min(1).max(9),
        joined_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const current = await supabaseAdmin.auth.admin.getUserById(data.member);
    if (current.error || !current.data.user) throw new Error("Member not found");
    const previousEmail = current.data.user.email ?? "";
    const previousMetadata = current.data.user.user_metadata ?? {};
    const emailChanged = data.email !== previousEmail.toLowerCase();
    const changed = await supabaseAdmin.auth.admin.updateUserById(data.member, {
      ...(emailChanged
        ? { email: data.email, email_confirm: Boolean(current.data.user.email_confirmed_at) }
        : {}),
      user_metadata: { ...previousMetadata, full_name: data.full_name, phone: data.phone },
    });
    if (changed.error) throw new Error("Could not update the login account");
    const saved = await context.supabase.rpc("admin_update_member", {
      p_member: data.member,
      p_member_no: data.member_no,
      p_email: data.email,
      p_full_name: data.full_name,
      p_phone: data.phone,
      p_interests: data.interests,
      p_tier_level: data.tier_level,
    });
    if (saved.error) {
      const rollback = await supabaseAdmin.auth.admin.updateUserById(data.member, {
        ...(emailChanged
          ? { email: previousEmail, email_confirm: Boolean(current.data.user.email_confirmed_at) }
          : {}),
        user_metadata: previousMetadata,
      });
      if (rollback.error) console.error("updateMember Auth rollback failed");
      throw new Error(saved.error.message);
    }
    if (data.joined_on) {
      const joined = await context.supabase.rpc("admin_set_member_joined", {
        p_member: data.member,
        p_joined_at: `${data.joined_on}T00:00:00Z`,
      });
      if (joined.error) throw new Error(joined.error.message);
    }
    return { ok: true };
  });

/** A manual ban prevents sign-in; the matching profile flag makes the state visible and effective immediately. */
export const setMemberActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ member: z.string().uuid(), active: z.boolean() }).parse(v))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    if (!canChangeAccountAccess(context.userId, data.member))
      throw new Error("You cannot change your own account status");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const changed = await supabaseAdmin.auth.admin.updateUserById(data.member, {
      ban_duration: data.active ? "none" : "876000h",
    });
    if (changed.error) throw new Error("Could not change account access");
    const saved = await context.supabase.rpc("admin_set_member_status", {
      p_member: data.member,
      p_active: data.active,
    });
    if (saved.error) {
      const rollback = await supabaseAdmin.auth.admin.updateUserById(data.member, {
        ban_duration: data.active ? "876000h" : "none",
      });
      if (rollback.error) console.error("setMemberActive Auth rollback failed");
      throw new Error(saved.error.message);
    }
    return { ok: true };
  });

/** Hard deletion is intentional: Auth cascades to the profile and its purchase, points and event history. */
export const deleteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ member: z.string().uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    if (!canChangeAccountAccess(context.userId, data.member))
      throw new Error("You cannot delete your own account");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const removed = await supabaseAdmin.auth.admin.deleteUser(data.member);
    if (removed.error) throw new Error("Could not delete the member");
    return { ok: true };
  });

/** Approval lifts the read-only state of a self-registered member. */
export const approveMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ member: z.string().uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("admin_approve_member", { p_member: data.member });
    if (r.error) throw new Error(r.error.message);
    return { ok: true };
  });

/** Read-only admin preview: never signs in as the member or records activity. */
export const getAdminMemberPreview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ member: z.string().uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const totals = await context.supabase.rpc("admin_member_preview_totals", { p_member: data.member });
    if (totals.error) throw new Error("Could not load totals");
    const [profile, tiers, sections, purchases, events, ledger, info, orders] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select(
          "member_no,email,full_name,phone,interests,tier_level,joined_at,tier_upgraded_at,last_activity_at,inactivity_checked_from,approved_at",
        )
        .eq("id", data.member)
        .single(),
      supabaseAdmin.from("membership_tiers").select(TIER_COLUMNS).order("level"),
      supabaseAdmin.from("reward_sections").select(SECTION_COLUMNS).order("sort"),
      supabaseAdmin
        .from("member_purchases")
        .select("id,label,amount,points_rate,points,sold_at")
        .eq("member_id", data.member)
        .order("sold_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(30),
      supabaseAdmin
        .from("member_events")
        .select("id,kind,from_level,to_level,created_at")
        .eq("member_id", data.member)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(30),
      supabaseAdmin
        .from("member_ledger")
        .select("id,account,amount,kind,note,created_at")
        .eq("member_id", data.member)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(30),
      Promise.resolve(totals),
      supabaseAdmin
        .from("member_orders")
        .select(MEMBER_ORDER_COLUMNS)
        .eq("member_id", data.member)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(10),
    ]);
    if (profile.error || tiers.error || sections.error || purchases.error || events.error || ledger.error || orders.error)
      throw new Error("تعذر قراءة بيانات العضوية");
    return {
      profile: profile.data,
      totals: totalsSchema.parse(totals.data),
      tiers: tiers.data,
      sections: sections.data,
      purchases: purchases.data,
      events: events.data,
      ledger: ledger.data,
      orders: orders.data,
      coupons: z.object({ coupons: z.array(couponSchema) }).parse(info.data).coupons,
    };
  });
