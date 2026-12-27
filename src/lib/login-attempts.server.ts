import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  escapeLike,
  resolveFailureReason,
  type LoginFailureReason,
  type LoginMethod,
  type LoginOutcome,
} from "./login-attempts";

type Admin = SupabaseClient<Database>;

/** Writes one failed attempt; a logging problem must never change the sign-in answer. */
export async function recordLoginFailure(
  admin: Admin,
  entry: {
    identifier: string;
    method: LoginMethod;
    reason: LoginFailureReason;
    member: string | null;
  },
) {
  const saved = await admin.rpc("record_login_failure", {
    p_identifier: entry.identifier,
    p_method: entry.method,
    p_reason: entry.reason,
    ...(entry.member ? { p_member: entry.member } : {}),
  });
  if (saved.error) console.error("record_login_failure failed:", saved.error.message);
}

/** Finds the member behind a typed email or membership number, with the address kept on the server. */
export async function findLoginProfile(admin: Admin, method: LoginMethod, identifier: string) {
  const found = await admin
    .from("profiles")
    .select("id,email,disabled_at")
    .ilike(method === "email" ? "email" : "member_no", escapeLike(identifier))
    .limit(1)
    .maybeSingle();
  return found.data;
}

/** Decides the stored reason from the account's real state, not from what the browser claims. */
export async function classifyLoginFailure(
  admin: Admin,
  method: LoginMethod,
  claimed: LoginOutcome,
  profile: { id: string; disabled_at: string | null } | null,
): Promise<LoginFailureReason> {
  if (!profile) return resolveFailureReason(method, claimed, null);
  if (claimed === "invalid") return "wrong_password";
  const account = await admin.auth.admin.getUserById(profile.id);
  const user = account.data.user;
  const banned = user?.banned_until ? new Date(user.banned_until).getTime() > Date.now() : false;
  return resolveFailureReason(method, claimed, {
    confirmed: Boolean(user?.email_confirmed_at),
    disabled: banned || Boolean(profile.disabled_at),
  });
}
