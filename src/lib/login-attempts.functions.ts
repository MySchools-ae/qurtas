import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  confirmationRedirect,
  isLoginFailureReason,
  loginOutcome,
  type LoginFailureReason,
  type LoginMethod,
} from "./login-attempts";
import {
  classifyLoginFailure,
  findLoginProfile,
  recordLoginFailure,
} from "./login-attempts.server";
import { publicClient } from "./supabase-public.server";

const emailSchema = z.string().trim().email().max(255);
const memberNoSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9-]{3,20}$/);
const identifierSchema = z.string().trim().min(3).max(255);
const methodOf = (identifier: string): LoginMethod =>
  identifier.includes("@") ? "email" : "member_no";

/**
 * The browser signs in by email itself; after a refusal it reports only the address and the outcome.
 * The password never reaches this function, and the stored reason comes from the account's real state.
 */
export const reportLoginFailure = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) =>
    z
      .object({ email: emailSchema, outcome: z.enum(["invalid", "unconfirmed", "disabled"]) })
      .parse(v),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const profile = await findLoginProfile(supabaseAdmin, "email", data.email);
    const reason = await classifyLoginFailure(
      supabaseAdmin,
      "email",
      data.outcome,
      profile ?? null,
    );
    await recordLoginFailure(supabaseAdmin, {
      identifier: data.email,
      method: "email",
      reason,
      member: profile?.id ?? null,
    });
    return { ok: true };
  });

/**
 * Sends the confirmation link again only when the typed password is right and the email is still
 * unconfirmed, so nobody can trigger mail for an account they cannot sign in to.
 */
export const resendConfirmation = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) =>
    z.object({ identifier: identifierSchema, password: z.string().min(1).max(72) }).parse(v),
  )
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const url = process.env["SUPABASE_URL"],
      key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return { ok: false };
    const method = methodOf(data.identifier);
    const parsed = (method === "email" ? emailSchema : memberNoSchema).safeParse(data.identifier);
    if (!parsed.success) return { ok: false };
    let email = parsed.data;
    if (method === "member_no") {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const profile = await findLoginProfile(supabaseAdmin, "member_no", parsed.data);
      if (!profile?.email) return { ok: false };
      email = profile.email;
    }
    const client = publicClient(url, key);
    const signed = await client.auth.signInWithPassword({ email, password: data.password });
    if (!signed.error || loginOutcome(signed.error) !== "unconfirmed") return { ok: false };
    const headers = getRequest().headers;
    const sent = await client.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: confirmationRedirect(headers.get("origin") ?? headers.get("referer")),
      },
    });
    if (sent.error) console.error("resendConfirmation failed:", sent.error.message);
    return { ok: !sent.error };
  });

type AdminContext = {
  userId: string;
  supabase: {
    rpc: (
      fn: "has_role",
      args: { _user_id: string; _role: "admin" },
    ) => PromiseLike<{ data: boolean | null }>;
  };
};
async function requireAdmin(context: AdminContext) {
  const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!role.data) throw new Error("Forbidden");
}

export type LoginFailureRow = {
  id: number;
  identifier: string;
  method: LoginMethod;
  reason: LoginFailureReason;
  attempts: number;
  first_at: string;
  last_at: string;
  member_no: string | null;
  full_name: string | null;
};

/** The administrator's log of failed sign-ins, newest first. */
export const getLoginFailures = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<LoginFailureRow[]> => {
    await requireAdmin(context);
    const found = await context.supabase
      .from("login_failures")
      .select("id,identifier,method,reason,attempts,first_at,last_at,profiles(member_no,full_name)")
      .order("last_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(500);
    if (found.error) throw new Error(found.error.message);
    return found.data.flatMap((row) =>
      isLoginFailureReason(row.reason)
        ? [
            {
              id: row.id,
              identifier: row.identifier,
              method: row.method === "member_no" ? ("member_no" as const) : ("email" as const),
              reason: row.reason,
              attempts: row.attempts,
              first_at: row.first_at,
              last_at: row.last_at,
              member_no: row.profiles?.member_no ?? null,
              full_name: row.profiles?.full_name ?? null,
            },
          ]
        : [],
    );
  });

export const deleteLoginFailure = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.number().int().positive() }).parse(v))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const removed = await context.supabase.from("login_failures").delete().eq("id", data.id);
    if (removed.error) throw new Error(removed.error.message);
    return { ok: true };
  });

export const clearLoginFailures = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const removed = await context.supabase.from("login_failures").delete().gt("id", 0);
    if (removed.error) throw new Error(removed.error.message);
    return { ok: true };
  });
