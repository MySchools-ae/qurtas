-- The purchase-request hold is now 24 hours, matching ORDER_HOLD_HOURS in src/lib/checkout.ts.
CREATE OR REPLACE FUNCTION public.expire_stale_orders() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n integer := 0;
BEGIN
  FOR r IN SELECT id FROM public.member_orders
    WHERE status = 'requested' AND confirmed_at IS NULL AND created_at <= now() - interval '24 hours'
    ORDER BY id FOR UPDATE SKIP LOCKED LOOP
    IF public.cancel_member_order(r.id, 'expired', NULL) THEN n := n + 1; END IF;
  END LOOP;
  RETURN n;
END $$;

REVOKE EXECUTE ON FUNCTION public.expire_stale_orders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_orders() TO service_role;