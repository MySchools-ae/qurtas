-- Reads the sign-in time from auth.users, so it runs as definer; the admin check stays first.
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
      u.last_sign_in_at AS last_seen_at, u.invited_at
    FROM f LEFT JOIN auth.users u ON u.id = f.id
    LEFT JOIN LATERAL (SELECT sum(amount) total, sum(points) points, count(*) n FROM public.member_purchases m WHERE m.member_id = f.id) t ON true
    ORDER BY f.joined_at DESC, f.id LIMIT least(greatest(p_limit,1),100) OFFSET greatest(p_offset,0)
  )
  SELECT jsonb_build_object('total', (SELECT count(*) FROM f), 'rows', coalesce((SELECT jsonb_agg(to_jsonb(page)) FROM page), '[]'::jsonb)) INTO r;
  RETURN r;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_members(text,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_members(text,integer,integer) TO authenticated, service_role;