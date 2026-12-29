ALTER TABLE public.coupons ADD COLUMN usage_rule text NOT NULL DEFAULT 'once'
  CONSTRAINT coupons_usage_rule_check CHECK (usage_rule IN ('once','no_excess'));

CREATE OR REPLACE FUNCTION public.member_coupon(p_member uuid, p_code text, p_subtotal numeric, OUT coupon_id bigint, OUT discount numeric)
 RETURNS record
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE c public.coupons;
BEGIN
  SELECT * INTO c FROM public.coupons WHERE code = upper(btrim(coalesce(p_code,'')));
  IF NOT FOUND OR NOT c.active
    OR (c.starts_on IS NOT NULL AND current_date < c.starts_on)
    OR (c.expires_on IS NOT NULL AND current_date > c.expires_on)
    OR NOT (c.for_all OR EXISTS (SELECT 1 FROM public.coupon_members cm WHERE cm.coupon_id = c.id AND cm.member_id = p_member))
    OR EXISTS (SELECT 1 FROM public.member_orders o WHERE o.coupon_id = c.id AND o.member_id = p_member AND o.status = 'requested')
    OR (c.discount_type = 'amount' AND c.usage_rule = 'no_excess' AND c.value > p_subtotal)
  THEN RETURN; END IF;
  coupon_id := c.id;
  discount := least(p_subtotal, CASE WHEN c.discount_type = 'percent' THEN round(p_subtotal * c.value / 100, 2) ELSE c.value END);
END $function$;

CREATE OR REPLACE FUNCTION public.member_checkout(p_member uuid, p_items jsonb, p_subtotal numeric, p_points numeric, p_wallet numeric, p_coupon text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE p public.profiles; v_sub numeric := round(coalesce(p_subtotal,0),2);
  v_points numeric := round(coalesce(p_points,0),2); v_wallet numeric := round(coalesce(p_wallet,0),2);
  v_code text := upper(btrim(coalesce(p_coupon,''))); v_coupon bigint; v_discount numeric := 0; v_after numeric; v_id bigint;
BEGIN
  SELECT * INTO p FROM public.profiles WHERE id = p_member FOR UPDATE;
  IF NOT FOUND OR p.approved_at IS NULL OR p.disabled_at IS NOT NULL OR p.archived_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_allowed'); END IF;
  IF v_sub <= 0 THEN RETURN jsonb_build_object('ok', false, 'reason', 'empty'); END IF;
  IF v_code <> '' THEN
    SELECT c.coupon_id, c.discount INTO v_coupon, v_discount FROM public.member_coupon(p_member, v_code, v_sub) c;
    IF v_coupon IS NULL THEN
      IF EXISTS (SELECT 1 FROM public.coupons k WHERE k.code = v_code AND k.discount_type = 'amount' AND k.usage_rule = 'no_excess' AND k.value > v_sub
          AND public.member_coupon(p_member, v_code, k.value) IS NOT NULL
          AND (public.member_coupon(p_member, v_code, k.value)).coupon_id IS NOT NULL) THEN
        RETURN jsonb_build_object('ok', false, 'reason', 'coupon_min');
      END IF;
      RETURN jsonb_build_object('ok', false, 'reason', 'coupon');
    END IF;
  END IF;
  v_after := v_sub - v_discount;
  IF v_points < 0 OR v_points > v_after OR v_points > public.member_balance(p_member,'points') THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'points'); END IF;
  IF v_wallet < 0 OR v_wallet > v_after - v_points OR v_wallet > public.member_balance(p_member,'wallet') THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'wallet'); END IF;
  IF v_discount + v_points + v_wallet <= 0 THEN RETURN jsonb_build_object('ok', false, 'reason', 'nothing'); END IF;
  INSERT INTO public.member_orders(member_id, items, subtotal, coupon_id, coupon_code, coupon_discount, points_used, wallet_used, net_due)
  VALUES (p_member, coalesce(p_items,'[]'::jsonb), v_sub, v_coupon, CASE WHEN v_coupon IS NULL THEN '' ELSE v_code END, v_discount, v_points, v_wallet, v_after - v_points - v_wallet)
  RETURNING id INTO v_id;
  IF v_points > 0 THEN INSERT INTO public.member_ledger(member_id, account, amount, kind, order_id) VALUES (p_member, 'points', -v_points, 'redeem', v_id); END IF;
  IF v_wallet > 0 THEN INSERT INTO public.member_ledger(member_id, account, amount, kind, order_id) VALUES (p_member, 'wallet', -v_wallet, 'redeem', v_id); END IF;
  UPDATE public.profiles SET last_activity_at = now(), inactivity_checked_from = now(), warnings_sent = 0 WHERE id = p_member;
  RETURN jsonb_build_object('ok', true, 'ref', 'QO-' || lpad(v_id::text, 6, '0'), 'subtotal', v_sub, 'coupon_code', CASE WHEN v_coupon IS NULL THEN '' ELSE v_code END,
    'coupon_discount', v_discount, 'points_used', v_points, 'wallet_used', v_wallet, 'net_due', v_after - v_points - v_wallet);
END $function$;

CREATE OR REPLACE FUNCTION public.my_checkout_info()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v uuid := auth.uid(); p public.profiles;
BEGIN
  IF v IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO p FROM public.profiles WHERE id = v;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'approved', p.approved_at IS NOT NULL AND p.disabled_at IS NULL AND p.archived_at IS NULL,
    'points', public.member_balance(v,'points'), 'wallet', public.member_balance(v,'wallet'),
    'coupons', coalesce((SELECT jsonb_agg(jsonb_build_object('code', c.code, 'discount_type', c.discount_type, 'value', c.value, 'expires_on', c.expires_on, 'usage_rule', c.usage_rule) ORDER BY c.id)
      FROM public.coupons c
      WHERE c.active AND (c.starts_on IS NULL OR current_date >= c.starts_on) AND (c.expires_on IS NULL OR current_date <= c.expires_on)
        AND (c.for_all OR EXISTS (SELECT 1 FROM public.coupon_members cm WHERE cm.coupon_id = c.id AND cm.member_id = v))
        AND NOT EXISTS (SELECT 1 FROM public.member_orders o WHERE o.coupon_id = c.id AND o.member_id = v AND o.status = 'requested')), '[]'::jsonb));
END $function$;

DROP FUNCTION public.admin_save_coupon(bigint,text,text,numeric,boolean,text,date,date,boolean,text);
CREATE FUNCTION public.admin_save_coupon(p_id bigint, p_code text, p_type text, p_value numeric, p_for_all boolean, p_member_nos text, p_starts date, p_expires date, p_active boolean, p_note text, p_rule text DEFAULT 'once')
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_code text := upper(btrim(coalesce(p_code,''))); v_id bigint := p_id; v_nos text[]; v_unknown text[]; v_ids uuid[];
  v_rule text := CASE WHEN p_type = 'amount' THEN coalesce(p_rule,'once') ELSE 'once' END;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF v_code !~ '^[A-Z0-9-]{3,30}$' THEN RETURN jsonb_build_object('ok', false, 'reason', 'code'); END IF;
  IF p_type NOT IN ('percent','amount') OR coalesce(p_value,0) <= 0 OR (p_type = 'percent' AND p_value > 100) THEN RETURN jsonb_build_object('ok', false, 'reason', 'value'); END IF;
  IF v_rule NOT IN ('once','no_excess') THEN RETURN jsonb_build_object('ok', false, 'reason', 'rule'); END IF;
  IF p_starts IS NOT NULL AND p_expires IS NOT NULL AND p_expires < p_starts THEN RETURN jsonb_build_object('ok', false, 'reason', 'dates'); END IF;
  IF EXISTS (SELECT 1 FROM public.coupons WHERE code = v_code AND id IS DISTINCT FROM v_id) THEN RETURN jsonb_build_object('ok', false, 'reason', 'exists'); END IF;
  SELECT coalesce(array_agg(DISTINCT upper(btrim(x))), '{}') INTO v_nos
  FROM regexp_split_to_table(coalesce(p_member_nos,''), '[,،;\s]+') x WHERE btrim(x) <> '';
  IF NOT coalesce(p_for_all,false) THEN
    IF cardinality(v_nos) = 0 THEN RETURN jsonb_build_object('ok', false, 'reason', 'members'); END IF;
    SELECT coalesce(array_agg(n), '{}') INTO v_unknown FROM unnest(v_nos) n WHERE NOT EXISTS (SELECT 1 FROM public.profiles WHERE upper(member_no) = n);
    IF cardinality(v_unknown) > 0 THEN RETURN jsonb_build_object('ok', false, 'reason', 'unknown', 'unknown', to_jsonb(v_unknown)); END IF;
    SELECT array_agg(id) INTO v_ids FROM public.profiles WHERE upper(member_no) = ANY(v_nos);
  END IF;
  IF v_id IS NULL THEN
    INSERT INTO public.coupons(code, discount_type, value, for_all, starts_on, expires_on, active, note, usage_rule)
    VALUES (v_code, p_type, round(p_value,2), coalesce(p_for_all,false), p_starts, p_expires, coalesce(p_active,true), left(btrim(coalesce(p_note,'')),300), v_rule)
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.coupons SET code = v_code, discount_type = p_type, value = round(p_value,2), for_all = coalesce(p_for_all,false),
      starts_on = p_starts, expires_on = p_expires, active = coalesce(p_active,true), note = left(btrim(coalesce(p_note,'')),300), usage_rule = v_rule WHERE id = v_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Coupon not found'; END IF;
  END IF;
  DELETE FROM public.coupon_members WHERE coupon_id = v_id;
  IF v_ids IS NOT NULL THEN INSERT INTO public.coupon_members(coupon_id, member_id) SELECT v_id, unnest(v_ids); END IF;
  RETURN jsonb_build_object('ok', true, 'id', v_id);
END $function$;
REVOKE EXECUTE ON FUNCTION public.admin_save_coupon(bigint,text,text,numeric,boolean,text,date,date,boolean,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_coupon(bigint,text,text,numeric,boolean,text,date,date,boolean,text,text) TO authenticated, service_role;