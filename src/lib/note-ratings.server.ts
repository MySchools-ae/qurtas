import { getRequestHeader } from "@tanstack/react-start/server";

/** The membership is derived from the validated bearer token, never from request data. */
export async function ratingMemberId(): Promise<string | null> {
  const token = /^Bearer\s+(.+)$/i.exec(getRequestHeader("authorization") ?? "")?.[1];
  if (!token) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) throw new Error("تعذر التحقق من الجلسة / Could not verify the session");
  return data.user.id;
}
