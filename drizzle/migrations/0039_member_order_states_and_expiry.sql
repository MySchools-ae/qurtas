ALTER TABLE public.member_orders
  ADD COLUMN confirmed_at timestamptz,
  ADD COLUMN cancel_reason text NOT NULL DEFAULT ''
    CONSTRAINT member_orders_cancel_reason_check CHECK (cancel_reason IN ('','admin','member','expired'));
UPDATE public.member_orders SET cancel_reason = 'admin' WHERE status = 'cancelled';
CREATE INDEX member_orders_pending_idx ON public.member_orders(created_at) WHERE status = 'requested' AND confirmed_at IS NULL;

-- Single place that cancels an order and writes its refunds; callers check who may cancel.
CREATE FUNCTION public.cancel_member_order(p_order bigint, p_reason text, p_by uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.member_orders;
BEGIN
  SELECT * INTO o FROM public.member_orders WHERE id = p_order FOR UPDATE;
  IF NOT FOUND OR o.status = 'cancelled' THEN RETURN false; END IF;
  UPDATE public.member_orders SET status = 'cancelled', cancelled_at = now(), cancel_reason = p_reason WHERE id = p_order;
  IF o.points_used > 0 THEN INSERT INTO public.member_ledger(member_id, account, amount, kind, order_id, created_by) VALUES (o.member_id, 'points', o.points_used, 'refund', o.id, p_by); END IF;
  IF o.wallet_used > 0 THEN INSERT INTO public.member_ledger(member_id, account, amount, kind, order_id, created_by) VALUES (o.member_id, 'wallet', o.wallet_used, 'refund', o.id, p_by); END IF;
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.admin_cancel_order(p_order bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.member_orders WHERE id = p_order) THEN RAISE EXCEPTION 'Order not found'; END IF;
  PERFORM public.cancel_member_order(p_order, 'admin', auth.uid());
END $$;

CREATE FUNCTION public.admin_confirm_order(p_order bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.member_orders;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO o FROM public.member_orders WHERE id = p_order FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.status = 'cancelled' THEN RAISE EXCEPTION 'Order cancelled'; END IF;
  UPDATE public.member_orders SET confirmed_at = coalesce(confirmed_at, now()) WHERE id = p_order;
END $$;

-- A member withdraws only their own order, and only while the sale is not confirmed.
CREATE FUNCTION public.member_cancel_order(p_order bigint) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := auth.uid(); o public.member_orders;
BEGIN
  IF v IS NULL OR NOT public.is_active_member(v) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO o FROM public.member_orders WHERE id = p_order AND member_id = v FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'reason', 'missing'); END IF;
  IF o.status = 'cancelled' THEN RETURN jsonb_build_object('ok', true); END IF;
  IF o.confirmed_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'confirmed'); END IF;
  PERFORM public.cancel_member_order(p_order, 'member', v);
  RETURN jsonb_build_object('ok', true);
END $$;

-- Orders left unconfirmed for 14 hours are cancelled so the coupon and balances return to the member.
CREATE FUNCTION public.expire_stale_orders() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n integer := 0;
BEGIN
  FOR r IN SELECT id FROM public.member_orders
    WHERE status = 'requested' AND confirmed_at IS NULL AND created_at <= now() - interval '14 hours'
    ORDER BY id FOR UPDATE SKIP LOCKED LOOP
    IF public.cancel_member_order(r.id, 'expired', NULL) THEN n := n + 1; END IF;
  END LOOP;
  RETURN n;
END $$;

REVOKE EXECUTE ON FUNCTION public.cancel_member_order(bigint,text,uuid), public.expire_stale_orders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_member_order(bigint,text,uuid), public.expire_stale_orders() TO service_role;
REVOKE EXECUTE ON FUNCTION public.admin_confirm_order(bigint), public.member_cancel_order(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_confirm_order(bigint), public.member_cancel_order(bigint) TO authenticated, service_role;