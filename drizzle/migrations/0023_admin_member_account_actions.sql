ALTER TABLE public.profiles ADD COLUMN disabled_at timestamptz;

CREATE OR REPLACE FUNCTION public.admin_members(p_search text, p_limit integer, p_offset integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE s text := btrim(coalesce(p_search,'')); r jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  WITH f AS (
    SELECT p.* FROM public.profiles p
    WHERE s = '' OR p.member_no ILIKE '%'||s||'%' OR p.full_name ILIKE '%'||s||'%' OR p.email ILIKE '%'||s||'%' OR p.phone ILIKE '%'||s||'%'
  ), page AS (
    SELECT f.*, coalesce(t.total,0) AS total_spend, coalesce(t.points,0) AS points, coalesce(t.n,0) AS purchases,
      u.last_sign_in_at AS last_seen_at, u.invited_at, (f.id = auth.uid()) AS is_current
    FROM f LEFT JOIN auth.users u ON u.id = f.id
    LEFT JOIN LATERAL (SELECT sum(amount) total, sum(points) points, count(*) n FROM public.member_purchases m WHERE m.member_id = f.id) t ON true
    ORDER BY f.joined_at DESC, f.id LIMIT least(greatest(p_limit,1),100) OFFSET greatest(p_offset,0)
  )
  SELECT jsonb_build_object('total', (SELECT count(*) FROM f), 'rows', coalesce((SELECT jsonb_agg(to_jsonb(page)) FROM page), '[]'::jsonb)) INTO r;
  RETURN r;
END $$;

CREATE FUNCTION public.admin_update_member(
  p_member uuid, p_member_no text, p_email text, p_full_name text,
  p_phone text, p_interests text, p_tier_level integer
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_no text := btrim(coalesce(p_member_no,''));
  v_email text := lower(btrim(coalesce(p_email,'')));
  v_name text := btrim(coalesce(p_full_name,''));
  v_old_level integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF v_no !~ '^[A-Za-z0-9-]{3,20}$' THEN RAISE EXCEPTION 'Invalid membership number'; END IF;
  IF position('@' in v_email) < 2 OR char_length(v_email) > 255 THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF char_length(v_name) < 2 OR char_length(v_name) > 120 THEN RAISE EXCEPTION 'Invalid name'; END IF;
  IF char_length(coalesce(p_phone,'')) > 30 OR char_length(coalesce(p_interests,'')) > 500 THEN RAISE EXCEPTION 'Invalid profile fields'; END IF;
  IF p_tier_level < 1 OR p_tier_level > 9 THEN RAISE EXCEPTION 'Invalid level'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE upper(member_no) = upper(v_no) AND id <> p_member) THEN RAISE EXCEPTION 'Membership number already used'; END IF;
  SELECT tier_level INTO v_old_level FROM public.profiles WHERE id = p_member FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
  UPDATE public.profiles SET member_no = v_no, email = v_email, full_name = v_name,
    phone = btrim(coalesce(p_phone,'')), interests = btrim(coalesce(p_interests,'')) WHERE id = p_member;
  IF v_old_level IS DISTINCT FROM p_tier_level THEN
    PERFORM public.admin_set_member_tier(p_member, p_tier_level);
  END IF;
END $$;

CREATE FUNCTION public.admin_set_member_status(p_member uuid, p_active boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_level integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_member = auth.uid() THEN RAISE EXCEPTION 'You cannot change your own account status'; END IF;
  SELECT tier_level INTO v_level FROM public.profiles WHERE id = p_member FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
  IF p_active THEN
    UPDATE public.profiles SET disabled_at = NULL, archived_at = NULL, last_activity_at = now(),
      inactivity_checked_from = now(), warnings_sent = 0 WHERE id = p_member;
  ELSE
    UPDATE public.profiles SET disabled_at = now() WHERE id = p_member;
  END IF;
  INSERT INTO public.member_events(member_id, kind, from_level, to_level)
  VALUES (p_member, CASE WHEN p_active THEN 'account_activated' ELSE 'account_disabled' END, v_level, v_level);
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
  SELECT jsonb_build_object('total_spend', coalesce(sum(amount),0), 'points', coalesce(sum(points),0), 'purchases', count(*))
  INTO r FROM public.member_purchases WHERE member_id = v;
  RETURN r;
END $$;

REVOKE EXECUTE ON FUNCTION public.admin_members(text,integer,integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_update_member(uuid,text,text,text,text,text,integer), public.admin_set_member_status(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_members(text,integer,integer), public.admin_update_member(uuid,text,text,text,text,text,integer), public.admin_set_member_status(uuid,boolean) TO authenticated, service_role;