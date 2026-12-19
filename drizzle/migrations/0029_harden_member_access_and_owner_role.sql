CREATE OR REPLACE FUNCTION public.is_active_member(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT _user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND disabled_at IS NULL) $function$;
REVOKE ALL ON FUNCTION public.is_active_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_member(uuid) TO authenticated, service_role;

ALTER POLICY profiles_read ON public.profiles
  USING ((id = (SELECT auth.uid()) AND disabled_at IS NULL) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
ALTER POLICY profiles_update_own ON public.profiles
  USING (id = (SELECT auth.uid()) AND approved_at IS NOT NULL AND disabled_at IS NULL)
  WITH CHECK (id = (SELECT auth.uid()) AND approved_at IS NOT NULL AND disabled_at IS NULL);
ALTER POLICY purchases_read ON public.member_purchases
  USING ((member_id = (SELECT auth.uid()) AND (SELECT public.is_active_member((SELECT auth.uid())))) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
ALTER POLICY events_read ON public.member_events
  USING ((member_id = (SELECT auth.uid()) AND (SELECT public.is_active_member((SELECT auth.uid())))) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
ALTER POLICY member_ledger_read ON public.member_ledger
  USING ((member_id = (SELECT auth.uid()) AND (SELECT public.is_active_member((SELECT auth.uid())))) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
ALTER POLICY member_orders_read ON public.member_orders
  USING ((member_id = (SELECT auth.uid()) AND (SELECT public.is_active_member((SELECT auth.uid())))) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE OR REPLACE FUNCTION public.my_membership()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v uuid := auth.uid(); r jsonb; v_disabled timestamptz; v_archived timestamptz;
BEGIN
  IF v IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  INSERT INTO public.profiles(id, member_no, email) VALUES (v, public.next_member_no(), coalesce(auth.jwt()->>'email',''))
  ON CONFLICT (id) DO NOTHING;
  SELECT disabled_at, archived_at INTO v_disabled, v_archived FROM public.profiles WHERE id = v;
  -- Only an administrator reactivates a disabled or archived account.
  IF v_disabled IS NOT NULL OR v_archived IS NOT NULL THEN RAISE EXCEPTION 'Account disabled'; END IF;
  UPDATE public.profiles SET last_activity_at = now(), inactivity_checked_from = now(), warnings_sent = 0 WHERE id = v;
  SELECT jsonb_build_object('total_spend', coalesce(sum(amount),0), 'purchases', count(*),
    'points', public.member_balance(v,'points'), 'wallet', public.member_balance(v,'wallet'))
  INTO r FROM public.member_purchases WHERE member_id = v;
  RETURN r;
END $function$;

CREATE OR REPLACE FUNCTION public.assign_qurtas_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- The owner role is bootstrapped once, only from a sign-in method that verifies the address itself.
  IF lower(NEW.email) = 'iqurtas@gmail.com' AND NEW.email_confirmed_at IS NOT NULL
     AND coalesce(NEW.raw_app_meta_data->>'provider','') IN ('email','google')
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
  ELSIF TG_OP = 'UPDATE' AND lower(OLD.email) = 'iqurtas@gmail.com' AND lower(NEW.email) <> 'iqurtas@gmail.com' THEN
    DELETE FROM public.user_roles WHERE user_id = NEW.id AND role = 'admin';
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.sync_member_sale(p_item bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE i public.souq_items; v_buyer text; v_member uuid; v_existing uuid; v_price numeric; v_rate numeric; p public.profiles;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO i FROM public.souq_items WHERE id = p_item;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT btrim(buyer_member_id) INTO v_buyer FROM public.souq_private WHERE item_id = p_item;
  IF i.sold AND NOT i.is_demo AND coalesce(v_buyer,'') <> '' THEN
    SELECT id INTO v_member FROM public.profiles WHERE upper(member_no) = upper(v_buyer);
  END IF;
  SELECT member_id INTO v_existing FROM public.member_purchases WHERE section = 'banknotes' AND item_id = p_item;
  IF v_existing IS NOT NULL AND v_existing IS DISTINCT FROM v_member THEN
    DELETE FROM public.member_purchases WHERE section = 'banknotes' AND item_id = p_item;
    v_existing := NULL;
  END IF;
  IF v_member IS NULL OR v_existing IS NOT NULL THEN RETURN; END IF;
  -- An administrator never credits a sale, its points or a tier upgrade to their own membership.
  IF v_member = auth.uid() THEN
    RAISE EXCEPTION 'لا يمكن تسجيل البيع على رقم عضويتك أنت (You cannot record a sale to your own membership)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.reward_sections WHERE key = 'banknotes' AND enabled) THEN RETURN; END IF;
  v_price := CASE
    WHEN coalesce(i.discount,0) = 0 OR (i.discount_start IS NOT NULL AND current_date < i.discount_start)
      OR (i.discount_end IS NOT NULL AND current_date > i.discount_end) THEN i.unit_price
    ELSE greatest(0, CASE WHEN i.discount_type = 'percent' THEN i.unit_price * (1 - least(i.discount,100) / 100) ELSE i.unit_price - i.discount END) END;
  SELECT * INTO p FROM public.profiles WHERE id = v_member;
  v_rate := coalesce(public.member_points_rate(p.tier_level, p.tier_upgraded_at, now(), v_price), 0);
  INSERT INTO public.member_purchases(member_id, section, item_id, label, amount, points_rate, points)
  VALUES (v_member, 'banknotes', p_item, i.order_code, v_price, v_rate, round(v_price * v_rate / 100, 2));
  UPDATE public.profiles SET last_activity_at = now(), inactivity_checked_from = now(), warnings_sent = 0, archived_at = NULL WHERE id = v_member;
  PERFORM public.apply_member_spend_upgrade(v_member);
END $function$;

-- Visits are recorded by the site's server only, which derives the visitor itself and skips administrators.
CREATE OR REPLACE FUNCTION public.record_souq_visit(p_item bigint, p_visitor uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ BEGIN
IF NOT EXISTS(SELECT 1 FROM public.souq_items s JOIN public.qurtapedias q ON q.id=s.qurtapedia_id WHERE s.id=p_item AND s.published AND s.deleted_at IS NULL AND q.published AND q.deleted_at IS NULL) THEN RETURN; END IF;
INSERT INTO public.souq_visits(item_id,visitor) VALUES(p_item,p_visitor) ON CONFLICT DO NOTHING;
IF FOUND THEN INSERT INTO public.souq_private(item_id,views_count) VALUES(p_item,1) ON CONFLICT(item_id) DO UPDATE SET views_count=souq_private.views_count+1; END IF;
END $function$;
REVOKE ALL ON FUNCTION public.record_souq_visit(bigint, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_souq_visit(bigint, uuid) TO service_role;