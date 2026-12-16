CREATE TABLE public.coupons(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL CHECK (code ~ '^[A-Z0-9-]{3,30}$'),
  discount_type text NOT NULL CHECK (discount_type IN ('percent','amount')),
  value numeric(12,2) NOT NULL CHECK (value > 0),
  for_all boolean NOT NULL DEFAULT false,
  starts_on date,
  expires_on date,
  active boolean NOT NULL DEFAULT true,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT coupons_code_key UNIQUE (code),
  CONSTRAINT coupons_percent_max CHECK (discount_type <> 'percent' OR value <= 100)
);
CREATE TABLE public.coupon_members(
  coupon_id bigint NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (coupon_id, member_id)
);
CREATE INDEX coupon_members_member_idx ON public.coupon_members(member_id);

CREATE TABLE public.member_orders(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric(12,2) NOT NULL CHECK (subtotal > 0),
  coupon_id bigint REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code text NOT NULL DEFAULT '',
  coupon_discount numeric(12,2) NOT NULL DEFAULT 0 CHECK (coupon_discount >= 0),
  points_used numeric(12,2) NOT NULL DEFAULT 0 CHECK (points_used >= 0),
  wallet_used numeric(12,2) NOT NULL DEFAULT 0 CHECK (wallet_used >= 0),
  net_due numeric(12,2) NOT NULL CHECK (net_due >= 0),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz
);
CREATE INDEX member_orders_member_idx ON public.member_orders(member_id, created_at DESC);
CREATE INDEX member_orders_created_idx ON public.member_orders(created_at DESC, id);

CREATE TABLE public.member_ledger(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account text NOT NULL CHECK (account IN ('points','wallet')),
  amount numeric(12,2) NOT NULL CHECK (amount <> 0),
  kind text NOT NULL CHECK (kind IN ('reward','deposit','adjustment','redeem','refund')),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 300),
  order_id bigint REFERENCES public.member_orders(id) ON DELETE SET NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX member_ledger_member_idx ON public.member_ledger(member_id, created_at DESC);

GRANT SELECT ON public.coupons, public.coupon_members, public.member_orders, public.member_ledger TO authenticated;
GRANT DELETE ON public.coupons TO authenticated;
GRANT ALL ON public.coupons, public.coupon_members, public.member_orders, public.member_ledger TO service_role;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY coupon_members_read ON public.coupon_members FOR SELECT TO authenticated
  USING (member_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY coupons_read ON public.coupons FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()),'admin'))
    OR (active AND (for_all OR EXISTS (SELECT 1 FROM public.coupon_members cm WHERE cm.coupon_id = id AND cm.member_id = (select auth.uid())))));
CREATE POLICY coupons_admin_delete ON public.coupons FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY member_orders_read ON public.member_orders FOR SELECT TO authenticated
  USING (member_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY member_ledger_read ON public.member_ledger FOR SELECT TO authenticated
  USING (member_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));

-- Balances are always sums: Q-Points = points earned on purchases + ledger movements; Q-Account = ledger movements.
CREATE FUNCTION public.member_balance(p_member uuid, p_account text) RETURNS numeric
LANGUAGE sql STABLE SET search_path=public AS $$
  SELECT coalesce((SELECT sum(amount) FROM public.member_ledger WHERE member_id = p_member AND account = p_account), 0)
       + CASE WHEN p_account = 'points'
           THEN coalesce((SELECT sum(points) FROM public.member_purchases WHERE member_id = p_member), 0) ELSE 0 END
$$;

-- Discount a coupon gives this member on a subtotal; NULL id when the coupon cannot be used.
CREATE FUNCTION public.member_coupon(p_member uuid, p_code text, p_subtotal numeric, OUT coupon_id bigint, OUT discount numeric)
LANGUAGE plpgsql STABLE SET search_path=public AS $$
DECLARE c public.coupons;
BEGIN
  SELECT * INTO c FROM public.coupons WHERE code = upper(btrim(coalesce(p_code,'')));
  IF NOT FOUND OR NOT c.active
    OR (c.starts_on IS NOT NULL AND current_date < c.starts_on)
    OR (c.expires_on IS NOT NULL AND current_date > c.expires_on)
    OR NOT (c.for_all OR EXISTS (SELECT 1 FROM public.coupon_members cm WHERE cm.coupon_id = c.id AND cm.member_id = p_member))
    OR EXISTS (SELECT 1 FROM public.member_orders o WHERE o.coupon_id = c.id AND o.member_id = p_member AND o.status = 'requested')
  THEN RETURN; END IF;
  coupon_id := c.id;
  discount := least(p_subtotal, CASE WHEN c.discount_type = 'percent' THEN round(p_subtotal * c.value / 100, 2) ELSE c.value END);
END $$;

CREATE OR REPLACE FUNCTION public.my_membership() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v uuid := auth.uid(); r jsonb; v_disabled timestamptz;
BEGIN
  IF v IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  INSERT INTO public.profiles(id, member_no, email) VALUES (v, public.next_member_no(), coalesce(auth.jwt()->>'email',''))
  ON CONFLICT (id) DO NOTHING;
  SELECT disabled_at INTO v_disabled FROM public.profiles WHERE id = v;
  IF v_disabled IS NOT NULL THEN RAISE EXCEPTION 'Account disabled'; END IF;
  UPDATE public.profiles SET last_activity_at = now(), inactivity_checked_from = now(), warnings_sent = 0, archived_at = NULL WHERE id = v;
  SELECT jsonb_build_object('total_spend', coalesce(sum(amount),0), 'purchases', count(*),
    'points', public.member_balance(v,'points'), 'wallet', public.member_balance(v,'wallet'))
  INTO r FROM public.member_purchases WHERE member_id = v;
  RETURN r;
END $$;

-- What the cart needs: balances and the coupons this member can still use today.
CREATE FUNCTION public.my_checkout_info() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v uuid := auth.uid(); p public.profiles;
BEGIN
  IF v IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO p FROM public.profiles WHERE id = v;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'approved', p.approved_at IS NOT NULL AND p.disabled_at IS NULL AND p.archived_at IS NULL,
    'points', public.member_balance(v,'points'), 'wallet', public.member_balance(v,'wallet'),
    'coupons', coalesce((SELECT jsonb_agg(jsonb_build_object('code', c.code, 'discount_type', c.discount_type, 'value', c.value, 'expires_on', c.expires_on) ORDER BY c.id)
      FROM public.coupons c
      WHERE c.active AND (c.starts_on IS NULL OR current_date >= c.starts_on) AND (c.expires_on IS NULL OR current_date <= c.expires_on)
        AND (c.for_all OR EXISTS (SELECT 1 FROM public.coupon_members cm WHERE cm.coupon_id = c.id AND cm.member_id = v))
        AND NOT EXISTS (SELECT 1 FROM public.member_orders o WHERE o.coupon_id = c.id AND o.member_id = v AND o.status = 'requested')), '[]'::jsonb));
END $$;

-- Called by the server only, after it priced the cart from current inventory.
CREATE FUNCTION public.member_checkout(p_member uuid, p_items jsonb, p_subtotal numeric, p_points numeric, p_wallet numeric, p_coupon text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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
    IF v_coupon IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'coupon'); END IF;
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
END $$;

CREATE FUNCTION public.admin_cancel_order(p_order bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.member_orders;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO o FROM public.member_orders WHERE id = p_order FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.status = 'cancelled' THEN RETURN; END IF;
  UPDATE public.member_orders SET status = 'cancelled', cancelled_at = now() WHERE id = p_order;
  IF o.points_used > 0 THEN INSERT INTO public.member_ledger(member_id, account, amount, kind, order_id, created_by) VALUES (o.member_id, 'points', o.points_used, 'refund', o.id, auth.uid()); END IF;
  IF o.wallet_used > 0 THEN INSERT INTO public.member_ledger(member_id, account, amount, kind, order_id, created_by) VALUES (o.member_id, 'wallet', o.wallet_used, 'refund', o.id, auth.uid()); END IF;
END $$;

-- Positive amounts add a reward or a deposit; negative amounts correct a balance and may not overdraw it.
CREATE FUNCTION public.admin_credit_member(p_member_no text, p_account text, p_amount numeric, p_note text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.profiles; v_amount numeric := round(coalesce(p_amount,0),2); v_balance numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_account NOT IN ('points','wallet') THEN RAISE EXCEPTION 'Invalid account'; END IF;
  IF v_amount = 0 OR abs(v_amount) > 1000000 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  SELECT * INTO p FROM public.profiles WHERE upper(member_no) = upper(btrim(coalesce(p_member_no,''))) FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'reason', 'member'); END IF;
  v_balance := public.member_balance(p.id, p_account);
  IF v_balance + v_amount < 0 THEN RETURN jsonb_build_object('ok', false, 'reason', 'balance', 'balance', v_balance); END IF;
  INSERT INTO public.member_ledger(member_id, account, amount, kind, note, created_by)
  VALUES (p.id, p_account, v_amount, CASE WHEN v_amount < 0 THEN 'adjustment' WHEN p_account = 'points' THEN 'reward' ELSE 'deposit' END,
    left(btrim(coalesce(p_note,'')), 300), auth.uid());
  RETURN jsonb_build_object('ok', true, 'balance', v_balance + v_amount, 'full_name', p.full_name, 'member_no', p.member_no);
END $$;

CREATE FUNCTION public.admin_set_member_joined(p_member uuid, p_joined_at timestamptz) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_joined_at IS NULL OR p_joined_at > now() + interval '1 day' OR p_joined_at < timestamptz '1990-01-01' THEN RAISE EXCEPTION 'Invalid date'; END IF;
  UPDATE public.profiles SET joined_at = p_joined_at WHERE id = p_member;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
END $$;

-- Member numbers are separated by commas; an unknown number stops the save so no member is silently skipped.
CREATE FUNCTION public.admin_save_coupon(p_id bigint, p_code text, p_type text, p_value numeric, p_for_all boolean, p_member_nos text,
  p_starts date, p_expires date, p_active boolean, p_note text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_code text := upper(btrim(coalesce(p_code,''))); v_id bigint := p_id; v_nos text[]; v_unknown text[]; v_ids uuid[];
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF v_code !~ '^[A-Z0-9-]{3,30}$' THEN RETURN jsonb_build_object('ok', false, 'reason', 'code'); END IF;
  IF p_type NOT IN ('percent','amount') OR coalesce(p_value,0) <= 0 OR (p_type = 'percent' AND p_value > 100) THEN RETURN jsonb_build_object('ok', false, 'reason', 'value'); END IF;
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
    INSERT INTO public.coupons(code, discount_type, value, for_all, starts_on, expires_on, active, note)
    VALUES (v_code, p_type, round(p_value,2), coalesce(p_for_all,false), p_starts, p_expires, coalesce(p_active,true), left(btrim(coalesce(p_note,'')),300))
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.coupons SET code = v_code, discount_type = p_type, value = round(p_value,2), for_all = coalesce(p_for_all,false),
      starts_on = p_starts, expires_on = p_expires, active = coalesce(p_active,true), note = left(btrim(coalesce(p_note,'')),300) WHERE id = v_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Coupon not found'; END IF;
  END IF;
  DELETE FROM public.coupon_members WHERE coupon_id = v_id;
  IF v_ids IS NOT NULL THEN INSERT INTO public.coupon_members(coupon_id, member_id) SELECT v_id, unnest(v_ids); END IF;
  RETURN jsonb_build_object('ok', true, 'id', v_id);
END $$;

CREATE OR REPLACE FUNCTION public.admin_members(p_search text, p_limit integer, p_offset integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE s text := btrim(coalesce(p_search,'')); r jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  WITH f AS (
    SELECT p.* FROM public.profiles p
    WHERE s = '' OR p.member_no ILIKE '%'||s||'%' OR p.full_name ILIKE '%'||s||'%' OR p.email ILIKE '%'||s||'%' OR p.phone ILIKE '%'||s||'%'
  ), page AS (
    SELECT f.*, coalesce(t.total,0) AS total_spend, public.member_balance(f.id,'points') AS points, public.member_balance(f.id,'wallet') AS wallet,
      coalesce(t.n,0) AS purchases, u.last_sign_in_at AS last_seen_at, u.invited_at, (u.email_confirmed_at IS NOT NULL) AS email_verified,
      (f.id = auth.uid()) AS is_current
    FROM f LEFT JOIN auth.users u ON u.id = f.id
    LEFT JOIN LATERAL (SELECT sum(amount) total, count(*) n FROM public.member_purchases m WHERE m.member_id = f.id) t ON true
    ORDER BY f.joined_at DESC, f.id LIMIT least(greatest(p_limit,1),100) OFFSET greatest(p_offset,0)
  )
  SELECT jsonb_build_object('total', (SELECT count(*) FROM f), 'rows', coalesce((SELECT jsonb_agg(to_jsonb(page)) FROM page), '[]'::jsonb)) INTO r;
  RETURN r;
END $$;

REVOKE EXECUTE ON FUNCTION public.member_balance(uuid,text), public.member_coupon(uuid,text,numeric),
  public.member_checkout(uuid,jsonb,numeric,numeric,numeric,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.member_balance(uuid,text), public.member_coupon(uuid,text,numeric),
  public.member_checkout(uuid,jsonb,numeric,numeric,numeric,text) TO service_role;
REVOKE EXECUTE ON FUNCTION public.my_checkout_info(), public.admin_cancel_order(bigint), public.admin_credit_member(text,text,numeric,text),
  public.admin_set_member_joined(uuid,timestamptz), public.admin_save_coupon(bigint,text,text,numeric,boolean,text,date,date,boolean,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_checkout_info(), public.admin_cancel_order(bigint), public.admin_credit_member(text,text,numeric,text),
  public.admin_set_member_joined(uuid,timestamptz), public.admin_save_coupon(bigint,text,text,numeric,boolean,text,date,date,boolean,text) TO authenticated, service_role;

UPDATE public.membership_tiers SET updated_at = updated_at WHERE false;