import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Signed-in user for session-driven controls; the root auth listener keeps it fresh. */
export function useSessionUser() {
  return useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      return user ? { id: user.id, email: user.email ?? "" } : null;
    },
    staleTime: Infinity,
  });
}
