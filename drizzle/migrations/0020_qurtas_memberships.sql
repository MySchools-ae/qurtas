CREATE TABLE public.membership_tiers(
  level integer PRIMARY KEY CHECK (level BETWEEN 1 AND 9),
  code text NOT NULL,
  color text NOT NULL,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  spend_threshold numeric,
  years_with_purchases numeric,
  years_without_purchases numeric,
  listing_fee_percent numeric NOT NULL DEFAULT 0,
  free_listings integer NOT NULL DEFAULT 0,
  points_rate_year1 numeric NOT NULL DEFAULT 0,
  points_rate_year2 numeric NOT NULL DEFAULT 0,
  points_rate_later numeric NOT NULL DEFAULT 0,
  points_min_order numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.membership_tiers TO anon, authenticated;
GRANT UPDATE ON public.membership_tiers TO authenticated;
GRANT ALL ON public.membership_tiers TO service_role;
ALTER TABLE public.membership_tiers ENABLE ROW LEVEL SECURITY;
CREATE POLICY tiers_read ON public.membership_tiers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY tiers_admin_update ON public.membership_tiers FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
INSERT INTO public.membership_tiers(level,code,color,name_ar,name_en,spend_threshold,years_with_purchases,years_without_purchases,listing_fee_percent,free_listings,points_rate_year1,points_rate_year2,points_rate_later,points_min_order) VALUES
 (1,'1','gray','الرمادية','Gray',1000,3,5,10,0,0.5,0.5,0.5,500),
 (2,'2','blue','الزرقاء','Blue',2000,2,3,5,0,1,1.5,1.5,0),
 (3,'3','green','الخضراء','Green',3500,2,2,2.5,0,2,2,2,0),
 (4,'4','orange','البرتقالية','Orange',5000,2,2,2,0,2.5,2.5,2.5,0),
 (5,'5','bronze','البرونزية','Bronze',8000,2,2,2,20,3,3,3,0),
 (6,'6','silver','الفضية','Silver',10000,2,2,2,50,3.5,3.5,3.5,0),
 (7,'7','gold','الذهبية','Gold',20000,2,2,2,70,4,4,4,0),
 (8,'8','permanent','الدائمة','Permanent',50000,5,5,2,150,4,4.5,5,0),
 (9,'8+','permanent_plus','الدائمة +8','Permanent 8+',NULL,NULL,NULL,0,250,5,5,5,0);

CREATE TABLE public.reward_sections(
  key text PRIMARY KEY,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.reward_sections TO anon, authenticated;
GRANT UPDATE ON public.reward_sections TO authenticated;
GRANT ALL ON public.reward_sections TO service_role;
ALTER TABLE public.reward_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY sections_read ON public.reward_sections FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY sections_admin_update ON public.reward_sections FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
INSERT INTO public.reward_sections(key,name_ar,name_en,enabled,sort) VALUES
 ('banknotes','سوق قرطاس — العملات الورقية','Souq Qurtas — Banknotes',true,1),
 ('coins','العملات المعدنية','Coins',false,2),
 ('auction','مزاد قرطاس','Qurtas Auction',false,3);

CREATE SEQUENCE public.member_no_seq START 1001;
CREATE FUNCTION public.next_member_no() RETURNS text LANGUAGE sql SET search_path=public AS $$ SELECT 'Q-' || nextval('public.member_no_seq') $$;

CREATE TABLE public.profiles(
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  member_no text NOT NULL UNIQUE,
  email text NOT NULL DEFAULT '',
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 30),
  interests text NOT NULL DEFAULT '' CHECK (char_length(interests) <= 500),
  tier_level integer NOT NULL DEFAULT 1 REFERENCES public.membership_tiers(level),
  joined_at timestamptz NOT NULL DEFAULT now(),
  tier_upgraded_at timestamptz NOT NULL DEFAULT now(),
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  inactivity_checked_from timestamptz NOT NULL DEFAULT now(),
  warnings_sent integer NOT NULL DEFAULT 0,
  last_warning_sent_at timestamptz,
  archived_at timestamptz
);
CREATE INDEX profiles_tier_level_idx ON public.profiles(tier_level);
CREATE INDEX profiles_joined_idx ON public.profiles(joined_at DESC, id);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, interests) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.member_purchases(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section text NOT NULL REFERENCES public.reward_sections(key),
  item_id bigint NOT NULL,
  label text NOT NULL DEFAULT '',
  amount numeric NOT NULL,
  points_rate numeric NOT NULL DEFAULT 0,
  points numeric NOT NULL DEFAULT 0,
  sold_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(section, item_id)
);
CREATE INDEX member_purchases_member_idx ON public.member_purchases(member_id, sold_at DESC);
GRANT SELECT ON public.member_purchases TO authenticated;
GRANT ALL ON public.member_purchases TO service_role;
ALTER TABLE public.member_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY purchases_read ON public.member_purchases FOR SELECT TO authenticated
  USING (member_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));

CREATE TABLE public.member_events(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL,
  from_level integer,
  to_level integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  emailed_at timestamptz
);
CREATE INDEX member_events_member_idx ON public.member_events(member_id, created_at DESC);
GRANT SELECT ON public.member_events TO authenticated;
GRANT ALL ON public.member_events TO service_role;
ALTER TABLE public.member_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY events_read ON public.member_events FOR SELECT TO authenticated
  USING (member_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));

-- Q-Points percentage for one purchase: nothing before 2026, tier 1 needs an order above its minimum.
CREATE FUNCTION public.member_points_rate(p_level integer, p_tier_since timestamptz, p_at timestamptz, p_amount numeric)
RETURNS numeric LANGUAGE sql STABLE SET search_path=public AS $$
  SELECT CASE
    WHEN p_at < timestamptz '2026-01-01 00:00:00+00' OR p_amount <= 0 THEN 0
    WHEN t.points_min_order > 0 AND p_amount <= t.points_min_order THEN 0
    WHEN p_at < p_tier_since + interval '365 days' THEN t.points_rate_year1
    WHEN p_at <= p_tier_since + interval '730 days' THEN t.points_rate_year2
    ELSE t.points_rate_later END
  FROM public.membership_tiers t WHERE t.level = p_level
$$;

-- Level reached once cumulative purchases exceed each tier's threshold.
CREATE FUNCTION public.member_level_for_spend(p_level integer, p_total numeric)
RETURNS integer LANGUAGE plpgsql STABLE SET search_path=public AS $$
DECLARE v integer := p_level; v_thr numeric;
BEGIN
  LOOP
    SELECT spend_threshold INTO v_thr FROM public.membership_tiers WHERE level = v;
    EXIT WHEN v >= 9 OR v_thr IS NULL OR p_total <= v_thr;
    v := v + 1;
  END LOOP;
  RETURN v;
END $$;

CREATE FUNCTION public.apply_member_spend_upgrade(p_member uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_level integer; v_new integer; v_total numeric;
BEGIN
  SELECT tier_level INTO v_level FROM public.profiles WHERE id = p_member FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT coalesce(sum(amount),0) INTO v_total FROM public.member_purchases WHERE member_id = p_member;
  v_new := public.member_level_for_spend(v_level, v_total);
  IF v_new > v_level THEN
    UPDATE public.profiles SET tier_level = v_new, tier_upgraded_at = now() WHERE id = p_member;
    INSERT INTO public.member_events(member_id, kind, from_level, to_level) VALUES (p_member, 'upgrade_spend', v_level, v_new);
  END IF;
END $$;

-- Records or removes the member purchase behind a market item, from its sold flag and buyer number.
CREATE FUNCTION public.sync_member_sale(p_item bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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
END $$;

CREATE FUNCTION public.handle_new_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  BEGIN
    INSERT INTO public.profiles(id, member_no, email, full_name, phone)
    VALUES (NEW.id, public.next_member_no(), coalesce(NEW.email,''),
      left(btrim(coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '')), 120),
      left(btrim(coalesce(NEW.raw_user_meta_data->>'phone','')), 30))
    ON CONFLICT (id) DO NOTHING;
    IF FOUND THEN INSERT INTO public.member_events(member_id, kind, to_level) VALUES (NEW.id, 'joined', 1); END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'member profile not created: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER qurtas_member_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_member();

INSERT INTO public.profiles(id, member_no, email, full_name, joined_at, tier_upgraded_at)
SELECT u.id, public.next_member_no(), coalesce(u.email,''), left(btrim(coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', '')),120), u.created_at, u.created_at
FROM auth.users u ORDER BY u.created_at;

-- Opens the member's own record: creates a missing profile, counts the visit as activity, returns totals.
CREATE FUNCTION public.my_membership() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v uuid := auth.uid(); r jsonb;
BEGIN
  IF v IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  INSERT INTO public.profiles(id, member_no, email) VALUES (v, public.next_member_no(), coalesce(auth.jwt()->>'email',''))
  ON CONFLICT (id) DO NOTHING;
  UPDATE public.profiles SET last_activity_at = now(), inactivity_checked_from = now(), warnings_sent = 0, archived_at = NULL WHERE id = v;
  SELECT jsonb_build_object('total_spend', coalesce(sum(amount),0), 'points', coalesce(sum(points),0), 'purchases', count(*))
  INTO r FROM public.member_purchases WHERE member_id = v;
  RETURN r;
END $$;

CREATE FUNCTION public.admin_members(p_search text, p_limit integer, p_offset integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path=public AS $$
DECLARE s text := btrim(coalesce(p_search,'')); r jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  WITH f AS (
    SELECT p.* FROM public.profiles p
    WHERE s = '' OR p.member_no ILIKE '%'||s||'%' OR p.full_name ILIKE '%'||s||'%' OR p.email ILIKE '%'||s||'%'
  ), page AS (
    SELECT f.*, coalesce(t.total,0) AS total_spend, coalesce(t.points,0) AS points, coalesce(t.n,0) AS purchases
    FROM f LEFT JOIN LATERAL (SELECT sum(amount) total, sum(points) points, count(*) n FROM public.member_purchases m WHERE m.member_id = f.id) t ON true
    ORDER BY f.joined_at DESC, f.id LIMIT least(greatest(p_limit,1),100) OFFSET greatest(p_offset,0)
  )
  SELECT jsonb_build_object('total', (SELECT count(*) FROM f), 'rows', coalesce((SELECT jsonb_agg(to_jsonb(page)) FROM page), '[]'::jsonb)) INTO r;
  RETURN r;
END $$;

CREATE FUNCTION public.admin_set_member_tier(p_member uuid, p_level integer) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_old integer;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_level < 1 OR p_level > 9 THEN RAISE EXCEPTION 'Invalid level'; END IF;
  SELECT tier_level INTO v_old FROM public.profiles WHERE id = p_member FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
  IF v_old = p_level THEN RETURN; END IF;
  UPDATE public.profiles SET tier_level = p_level, tier_upgraded_at = now(), inactivity_checked_from = now(), warnings_sent = 0 WHERE id = p_member;
  INSERT INTO public.member_events(member_id, kind, from_level, to_level) VALUES (p_member, 'admin_change', v_old, p_level);
END $$;

-- Daily check: archive after 730 idle days, step down after 365, warn at 335 and 358, then time-based upgrades.
CREATE FUNCTION public.run_membership_daily() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE m record; v_arch int := 0; v_down int := 0; v_warn int := 0; v_up int := 0; v_days int; v_years numeric;
BEGIN
  FOR m IN SELECT p.* FROM public.profiles p WHERE p.archived_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role = 'admin') FOR UPDATE LOOP
    IF m.last_activity_at <= now() - interval '730 days' THEN
      UPDATE public.profiles SET archived_at = now() WHERE id = m.id;
      INSERT INTO public.member_events(member_id, kind, from_level, to_level) VALUES (m.id, 'archived', m.tier_level, m.tier_level);
      v_arch := v_arch + 1; CONTINUE;
    END IF;
    v_days := floor(extract(epoch FROM now() - m.inactivity_checked_from) / 86400);
    IF m.tier_level > 1 AND v_days >= 365 THEN
      UPDATE public.profiles SET tier_level = m.tier_level - 1, tier_upgraded_at = now(), inactivity_checked_from = now(), warnings_sent = 0 WHERE id = m.id;
      INSERT INTO public.member_events(member_id, kind, from_level, to_level) VALUES (m.id, 'downgrade_inactive', m.tier_level, m.tier_level - 1);
      v_down := v_down + 1; CONTINUE;
    END IF;
    IF m.tier_level > 1 AND ((v_days >= 358 AND m.warnings_sent < 2) OR (v_days >= 335 AND m.warnings_sent < 1)) THEN
      UPDATE public.profiles SET warnings_sent = CASE WHEN v_days >= 358 THEN 2 ELSE 1 END, last_warning_sent_at = now() WHERE id = m.id;
      INSERT INTO public.member_events(member_id, kind, from_level, to_level)
      VALUES (m.id, CASE WHEN v_days >= 358 THEN 'warning_7' ELSE 'warning_30' END, m.tier_level, m.tier_level - 1);
      v_warn := v_warn + 1;
    END IF;
    SELECT CASE WHEN EXISTS (SELECT 1 FROM public.member_purchases x WHERE x.member_id = m.id) THEN t.years_with_purchases ELSE t.years_without_purchases END
    INTO v_years FROM public.membership_tiers t WHERE t.level = m.tier_level;
    IF m.tier_level < 9 AND v_years IS NOT NULL AND m.tier_upgraded_at + (v_years * interval '1 year') <= now() THEN
      UPDATE public.profiles SET tier_level = m.tier_level + 1, tier_upgraded_at = now() WHERE id = m.id;
      INSERT INTO public.member_events(member_id, kind, from_level, to_level) VALUES (m.id, 'upgrade_time', m.tier_level, m.tier_level + 1);
      v_up := v_up + 1;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('archived', v_arch, 'downgraded', v_down, 'warned', v_warn, 'upgraded', v_up);
END $$;

REVOKE EXECUTE ON FUNCTION public.next_member_no(), public.apply_member_spend_upgrade(uuid), public.handle_new_member(), public.run_membership_daily(),
  public.sync_member_sale(bigint), public.my_membership(), public.admin_members(text,integer,integer), public.admin_set_member_tier(uuid,integer),
  public.member_points_rate(integer,timestamptz,timestamptz,numeric), public.member_level_for_spend(integer,numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_member_sale(bigint), public.my_membership(), public.admin_members(text,integer,integer), public.admin_set_member_tier(uuid,integer),
  public.member_points_rate(integer,timestamptz,timestamptz,numeric), public.member_level_for_spend(integer,numeric) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.run_membership_daily(), public.next_member_no(), public.apply_member_spend_upgrade(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.save_souq_item(p_data jsonb, p_cost numeric DEFAULT NULL::numeric)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ DECLARE v_id bigint; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
v_id=(p_data->>'id')::bigint;
IF v_id IS NULL THEN INSERT INTO public.souq_items(qurtapedia_id,order_code) VALUES((p_data->>'qurtapedia_id')::bigint,p_data->>'order_code') RETURNING id INTO v_id; END IF;
UPDATE public.souq_items SET qurtapedia_id=(p_data->>'qurtapedia_id')::bigint,order_code=p_data->>'order_code',headline_id=(p_data->>'headline_id')::bigint,grade_id=(p_data->>'grade_id')::bigint,condition_ids=ARRAY(SELECT jsonb_array_elements_text(p_data->'condition_ids')::bigint),serial=p_data->>'serial',serial_color=p_data->>'serial_color',front_face=p_data->>'front_face',back_face=p_data->>'back_face',additional_images=p_data->'additional_images',description_ar=p_data->>'description_ar',description_en=p_data->>'description_en',unit_price=(p_data->>'unit_price')::numeric,discount=(p_data->>'discount')::numeric,discount_type=p_data->>'discount_type',discount_start=NULLIF(p_data->>'discount_start','')::date,discount_end=NULLIF(p_data->>'discount_end','')::date,stock=(p_data->>'stock')::int,sold=(p_data->>'sold')::boolean,published=(p_data->>'published')::boolean,featured=(p_data->>'featured')::boolean,is_demo=(p_data->>'is_demo')::boolean,updated_at=now() WHERE id=v_id AND deleted_at IS NULL;
IF NOT FOUND THEN RAISE EXCEPTION 'Item unavailable'; END IF;
IF p_data ? 'prefix' THEN UPDATE public.souq_items SET prefix=btrim(COALESCE(p_data->>'prefix','')) WHERE id=v_id; END IF;
INSERT INTO public.souq_private(item_id,purchase_price) VALUES(v_id,p_cost) ON CONFLICT(item_id) DO UPDATE SET purchase_price=EXCLUDED.purchase_price;
-- Sale details are written only when the caller sends them, so older clients keep stored values.
IF p_data ? 'purchase_date' THEN UPDATE public.souq_private SET purchase_date=NULLIF(p_data->>'purchase_date','')::date WHERE item_id=v_id; END IF;
IF p_data ? 'buyer_member_id' THEN UPDATE public.souq_private SET buyer_member_id=COALESCE(p_data->>'buyer_member_id','') WHERE item_id=v_id; END IF;
-- A sold item with a member's number becomes that member's purchase; undoing the sale removes it and its points.
PERFORM public.sync_member_sale(v_id);
RETURN v_id;
END $function$;