import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { siteMediaUrl } from "./site-media";

export type SiteIdentity = { logo: string | null };

export const getSiteIdentity = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteIdentity> => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return { logo: null };
    try {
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
      const { data, error } = await client
        .from("site_media")
        .select("slot,path,updated_at")
        .not("slot", "is", null);
      if (error) throw new Error(error.message);
      const logo = data.find((row) => row.slot === "logo");
      return { logo: logo ? siteMediaUrl(url, logo) : null };
    } catch (error) {
      console.error("site identity unavailable", error);
      return { logo: null };
    }
  },
);
