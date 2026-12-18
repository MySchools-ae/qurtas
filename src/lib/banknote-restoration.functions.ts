import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseRestorationInput } from "./banknote-restoration";

export const restoreBanknote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parseRestorationInput)
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("غير مصرح / Forbidden");
    const { restoreBanknoteCrop } = await import("./banknote-restoration.server");
    return restoreBanknoteCrop(data.image, data.mask);
  });
