/**
 * Cancels purchase requests left unconfirmed past the hold period, returning their coupon and balances.
 * Called before reads that show coupons, balances or orders, so the hold ends on time without a frequent job.
 */
export async function expireStaleOrders() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const r = await supabaseAdmin.rpc("expire_stale_orders");
  if (r.error) console.error("expire_stale_orders failed:", r.error.message);
}
