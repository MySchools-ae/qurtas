import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { findLoginProfile } from "./login-attempts.server";
import { shouldNotifyExistingAccount, signupNoticeKey, SIGN_IN_URL } from "./signup-notice";

/**
 * Called after a sign-up that created nothing because the address already has an account.
 * The answer is always the same, so the browser learns nothing about who is a member; the
 * account's real state is read here and only its owner's inbox hears about the attempt.
 */
export const reportSignupAttempt = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) =>
    z.object({ email: z.string().trim().email().max(255) }).parse(v),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const profile = await findLoginProfile(supabaseAdmin, "email", data.email);
      if (!profile?.email) return { ok: true };
      const account = await supabaseAdmin.auth.admin.getUserById(profile.id);
      const user = account.data.user;
      const banned = user?.banned_until
        ? new Date(user.banned_until).getTime() > Date.now()
        : false;
      const notify = shouldNotifyExistingAccount(
        user
          ? {
              confirmed: Boolean(user.email_confirmed_at),
              disabled: banned || Boolean(profile.disabled_at),
            }
          : null,
      );
      if (!notify) return { ok: true };
      const { sendTemplateEmail } = await import("./email-templates/send-email");
      await sendTemplateEmail("existing-account-notice", profile.email, {
        templateData: { signInUrl: SIGN_IN_URL },
        idempotencyKey: signupNoticeKey(profile.id, new Date()),
      });
    } catch (error) {
      console.error("reportSignupAttempt failed:", error instanceof Error ? error.message : error);
    }
    return { ok: true };
  });
