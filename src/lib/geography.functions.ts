import { createServerFn } from "@tanstack/react-start";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Geography } from "./geography";

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("الاتصال غير متاح");
  return createClient<Database>(url, key, {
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
}

async function readAll(client: SupabaseClient<Database>): Promise<Geography> {
  const continents = await client
    .from("continents")
    .select("*")
    .is("deleted_at", null)
    .order("sort");
  if (continents.error) throw new Error(continents.error.message);
  const countries: Geography["countries"] = [];
  const links: Geography["links"] = [];
  for (let offset = 0; ; offset += 1000) {
    const result = await client
      .from("countries")
      .select("*")
      .is("deleted_at", null)
      .order("id")
      .range(offset, offset + 999);
    if (result.error) throw new Error(result.error.message);
    countries.push(...result.data);
    if (result.data.length < 1000) break;
  }
  for (let offset = 0; ; offset += 1000) {
    const result = await client
      .from("continent_countries")
      .select("*")
      .order("id")
      .range(offset, offset + 999);
    if (result.error) throw new Error(result.error.message);
    links.push(...result.data);
    if (result.data.length < 1000) break;
  }
  return { continents: continents.data, countries, links };
}
export const getPublicGeography = createServerFn({ method: "GET" }).handler(async () =>
  readAll(publicClient()),
);

export const getCurrencyMarks = createServerFn({ method: "GET" }).handler(async () => {
  const result = await publicClient()
    .from("countries")
    .select("currency_code,currency_icon")
    .is("deleted_at", null)
    .in("currency_code", ["AED", "SAR"])
    .order("id");
  if (result.error) throw new Error(result.error.message);
  const marks: Record<string, string> = {};
  for (const row of result.data) {
    const code = row.currency_code?.trim().toUpperCase();
    const icon = row.currency_icon?.trim();
    if (code && icon && !marks[code]) marks[code] = icon;
  }
  return marks;
});
export const getAdminGeography = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data)
      throw new Error("هذه الصفحة مخصصة لمسؤول قرطاس. لم تُمنح صلاحية الإدارة لهذا الحساب بعد.");
    return readAll(context.supabase);
  });
