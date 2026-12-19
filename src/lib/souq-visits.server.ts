import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { visitorIdFromAddress } from "./souq-visits";

/** Counts one inspection per network address per day; the visitor is derived here, never sent by the browser. */
export async function recordVisit(item: number): Promise<void> {
  const address =
    getRequestHeader("cf-connecting-ip") ?? getRequestIP({ xForwardedFor: true }) ?? null;
  const visitor = await visitorIdFromAddress(address);
  if (!visitor) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const token = /^Bearer\s+(.+)$/i.exec(getRequestHeader("authorization") ?? "")?.[1];
  if (token) {
    const user = await supabaseAdmin.auth.getUser(token);
    const id = user.data.user?.id;
    if (id) {
      const role = await supabaseAdmin
        .from("user_roles")
        .select("id")
        .eq("user_id", id)
        .eq("role", "admin")
        .maybeSingle();
      // Administrator inspections never count.
      if (role.error || role.data) return;
    }
  }
  const r = await supabaseAdmin.rpc("record_souq_visit", { p_item: item, p_visitor: visitor });
  if (r.error) console.error("record visit failed:", r.error.message);
}
