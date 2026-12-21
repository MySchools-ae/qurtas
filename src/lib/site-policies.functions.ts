import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { policySchema, policySlug, sanitizePolicy } from "./site-policies";

export const getSitePolicy = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ slug: policySlug }).parse(input))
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
    const result = await client
      .from("site_policies")
      .select(
        "slug,title_ar,title_en,description_ar,description_en,body_ar,body_en,revision,updated_at",
      )
      .eq("slug", data.slug)
      .single();
    if (result.error) throw new Error("تعذر تحميل السياسة / Policy unavailable");
    return {
      ...result.data,
      body_ar: sanitizePolicy(result.data.body_ar),
      body_en: sanitizePolicy(result.data.body_en),
    };
  });

export const getAdminPolicies = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("غير مصرح / Forbidden");
    const result = await context.supabase.from("site_policies").select("*").order("slug");
    if (result.error) throw new Error("تعذر تحميل السياسات / Policies unavailable");
    const counts = await Promise.all(
      ["ar", "en"].map((language) =>
        context.supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .is("disabled_at", null)
          .is("archived_at", null)
          .not("approved_at", "is", null)
          .eq("preferred_language", language),
      ),
    );
    if (counts.some((count) => count.error))
      throw new Error("تعذر تحميل عدد الأعضاء / Member count unavailable");
    return {
      policies: result.data,
      recipients: { ar: counts[0]?.count ?? 0, en: counts[1]?.count ?? 0 },
    };
  });

export const saveSitePolicy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => policySchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("غير مصرح / Forbidden");
    const { slug, revision, ...patch } = data;
    const result = await context.supabase
      .from("site_policies")
      .update({
        ...patch,
        body_ar: sanitizePolicy(data.body_ar),
        body_en: sanitizePolicy(data.body_en),
      })
      .eq("slug", slug)
      .eq("revision", revision)
      .select("*")
      .maybeSingle();
    if (result.error) throw new Error("تعذر حفظ السياسة / Could not save policy");
    if (!result.data)
      throw new Error(
        "تغيرت السياسة من مسؤول آخر؛ أعد تحميلها قبل الحفظ / Policy changed; reload before saving",
      );
    return result.data;
  });

export const translateSitePolicy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({ text: z.string().trim().min(1).max(60000), target: z.enum(["ar", "en"]) })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("غير مصرح / Forbidden");
    const { translatePolicyHtml } = await import("./site-policies.server");
    return translatePolicyHtml(sanitizePolicy(data.text), data.target);
  });
