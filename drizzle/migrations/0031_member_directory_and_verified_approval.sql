CREATE FUNCTION public.admin_member_directory(p_search text, p_limit integer, p_offset integer, p_sort text, p_desc boolean, p_group text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE
  s text := btrim(coalesce(p_search,''));
  v_sort text := CASE WHEN p_sort IN ('member_no','member','email_verified','phone','tier_level','total_spend','points','wallet','coupon_total','joined_at','last_activity_at','last_seen_at','status') THEN p_sort ELSE 'joined_at' END;
  v_desc boolean := coalesce(p_desc, true);
  r jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  WITH f AS (
    SELECT p.* FROM public.profiles p JOIN auth.users au ON au.id = p.id
    WHERE (CASE WHEN au.email_confirmed_at IS NULL THEN 'unconfirmed' WHEN p.approved_at IS NULL THEN 'pending' ELSE 'members' END) = p_group
    AND (s = '' OR p.member_no ILIKE '%'||s||'%' OR p.full_name ILIKE '%'||s||'%' OR p.email ILIKE '%'||s||'%' OR p.phone ILIKE '%'||s||'%')
  ), enriched AS (
    SELECT f.*, coalesce(t.total,0) AS total_spend, public.member_balance(f.id,'points') AS points, public.member_balance(f.id,'wallet') AS wallet,
      coalesce(c.total,0) AS coupon_total, coalesce(t.n,0) AS purchases, u.last_sign_in_at AS last_seen_at, u.invited_at, u.email_confirmed_at,
      (u.email_confirmed_at IS NOT NULL) AS email_verified, (f.id = auth.uid()) AS is_current,
      CASE WHEN f.archived_at IS NOT NULL OR f.disabled_at IS NOT NULL THEN 1
        WHEN f.approved_at IS NULL THEN 2
        WHEN u.invited_at IS NOT NULL AND u.last_sign_in_at IS NULL THEN 3 ELSE 4 END AS status_sort
    FROM f LEFT JOIN auth.users u ON u.id = f.id
    LEFT JOIN LATERAL (SELECT sum(amount) total, count(*) n FROM public.member_purchases m WHERE m.member_id = f.id) t ON true
    LEFT JOIN LATERAL (
      SELECT sum(cp.value) total FROM public.coupons cp
      WHERE cp.discount_type = 'amount' AND cp.active
        AND (cp.starts_on IS NULL OR current_date >= cp.starts_on)
        AND (cp.expires_on IS NULL OR current_date <= cp.expires_on)
        AND (cp.for_all OR EXISTS (SELECT 1 FROM public.coupon_members cm WHERE cm.coupon_id = cp.id AND cm.member_id = f.id))
        AND NOT EXISTS (SELECT 1 FROM public.member_orders o WHERE o.coupon_id = cp.id AND o.member_id = f.id AND o.status = 'requested')
    ) c ON true
  ), ordered AS (
    SELECT e.*, row_number() OVER (
      ORDER BY
        CASE WHEN v_sort = 'member_no' AND NOT v_desc THEN lower(e.member_no) END ASC NULLS LAST,
        CASE WHEN v_sort = 'member' AND NOT v_desc THEN lower(e.full_name) END ASC NULLS LAST,
        CASE WHEN v_sort = 'phone' AND NOT v_desc THEN lower(e.phone) END ASC NULLS LAST,
        CASE WHEN v_sort = 'email_verified' AND NOT v_desc THEN e.email_verified END ASC NULLS LAST,
        CASE WHEN v_sort = 'tier_level' AND NOT v_desc THEN e.tier_level END ASC NULLS LAST,
        CASE WHEN v_sort = 'total_spend' AND NOT v_desc THEN e.total_spend END ASC NULLS LAST,
        CASE WHEN v_sort = 'points' AND NOT v_desc THEN e.points END ASC NULLS LAST,
        CASE WHEN v_sort = 'wallet' AND NOT v_desc THEN e.wallet END ASC NULLS LAST,
        CASE WHEN v_sort = 'coupon_total' AND NOT v_desc THEN e.coupon_total END ASC NULLS LAST,
        CASE WHEN v_sort = 'joined_at' AND NOT v_desc THEN e.joined_at END ASC NULLS LAST,
        CASE WHEN v_sort = 'last_activity_at' AND NOT v_desc THEN e.last_activity_at END ASC NULLS LAST,
        CASE WHEN v_sort = 'last_seen_at' AND NOT v_desc THEN e.last_seen_at END ASC NULLS LAST,
        CASE WHEN v_sort = 'status' AND NOT v_desc THEN e.status_sort END ASC NULLS LAST,
        CASE WHEN v_sort = 'member_no' AND v_desc THEN lower(e.member_no) END DESC NULLS LAST,
        CASE WHEN v_sort = 'member' AND v_desc THEN lower(e.full_name) END DESC NULLS LAST,
        CASE WHEN v_sort = 'phone' AND v_desc THEN lower(e.phone) END DESC NULLS LAST,
        CASE WHEN v_sort = 'email_verified' AND v_desc THEN e.email_verified END DESC NULLS LAST,
        CASE WHEN v_sort = 'tier_level' AND v_desc THEN e.tier_level END DESC NULLS LAST,
        CASE WHEN v_sort = 'total_spend' AND v_desc THEN e.total_spend END DESC NULLS LAST,
        CASE WHEN v_sort = 'points' AND v_desc THEN e.points END DESC NULLS LAST,
        CASE WHEN v_sort = 'wallet' AND v_desc THEN e.wallet END DESC NULLS LAST,
        CASE WHEN v_sort = 'coupon_total' AND v_desc THEN e.coupon_total END DESC NULLS LAST,
        CASE WHEN v_sort = 'joined_at' AND v_desc THEN e.joined_at END DESC NULLS LAST,
        CASE WHEN v_sort = 'last_activity_at' AND v_desc THEN e.last_activity_at END DESC NULLS LAST,
        CASE WHEN v_sort = 'last_seen_at' AND v_desc THEN e.last_seen_at END DESC NULLS LAST,
        CASE WHEN v_sort = 'status' AND v_desc THEN e.status_sort END DESC NULLS LAST,
        e.joined_at DESC, e.id
    ) AS ord
    FROM enriched e
  ), page AS (
    SELECT * FROM ordered ORDER BY ord LIMIT least(greatest(p_limit,1),100) OFFSET greatest(p_offset,0)
  )
  SELECT jsonb_build_object('counts', (SELECT jsonb_build_object('members',count(*) FILTER (WHERE u.email_confirmed_at IS NOT NULL AND p.approved_at IS NOT NULL),'pending',count(*) FILTER (WHERE u.email_confirmed_at IS NOT NULL AND p.approved_at IS NULL),'unconfirmed',count(*) FILTER (WHERE u.email_confirmed_at IS NULL)) FROM public.profiles p JOIN auth.users u ON u.id=p.id), 'total', (SELECT count(*) FROM f), 'rows', coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY page.ord) FROM page), '[]'::jsonb)) INTO r;
  RETURN r;
END $$;


REVOKE ALL ON FUNCTION public.admin_member_directory(text,integer,integer,text,boolean,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_member_directory(text,integer,integer,text,boolean,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reject_disposable_signup() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF lower(split_part(NEW.email,'@',2)) = ANY(ARRAY['tempmail.com','10minutemail.com','guerrillamail.com','guerrillamail.net','mailinator.com','yopmail.com','throwawaymail.com','temp-mail.org']) THEN
  RAISE EXCEPTION 'Use a permanent email address';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.reject_disposable_signup() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER reject_disposable_signup BEFORE INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.reject_disposable_signup();
CREATE OR REPLACE FUNCTION public.admin_approve_member(p_member uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_level integer;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=p_member AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'Email must be confirmed before approval'; END IF;
 UPDATE public.profiles SET approved_at=now() WHERE id=p_member AND approved_at IS NULL RETURNING tier_level INTO v_level;
 IF FOUND THEN INSERT INTO public.member_events(member_id,kind,from_level,to_level) VALUES(p_member,'approved',v_level,v_level); END IF;
END $$;
