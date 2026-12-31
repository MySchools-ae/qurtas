import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Daily membership check: time-based upgrades and the inactivity policy. */
export const Route = createFileRoute("/api/public/jobs/membership-daily")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const expired = await supabaseAdmin.rpc("expire_stale_orders");
        if (expired.error) console.error(expired.error);
        const r = await supabaseAdmin.rpc("run_membership_daily");
        if (r.error) {
          console.error(r.error);
          return Response.json({ success: false }, { status: 500 });
        }
        return Response.json({ success: true, result: r.data });
      },
    },
  },
});
