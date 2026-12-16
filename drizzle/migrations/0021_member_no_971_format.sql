ALTER SEQUENCE public.member_no_seq RESTART WITH 5001;
CREATE OR REPLACE FUNCTION public.next_member_no() RETURNS text LANGUAGE sql SET search_path=public AS $$ SELECT '971' || lpad(nextval('public.member_no_seq')::text, 4, '0') $$;
UPDATE public.profiles SET member_no = public.next_member_no() WHERE member_no LIKE 'Q-%';

CREATE FUNCTION public.admin_set_member_no(p_member uuid, p_member_no text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v text := btrim(coalesce(p_member_no,''));
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF v !~ '^[A-Za-z0-9-]{3,20}$' THEN RAISE EXCEPTION 'Invalid membership number'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE upper(member_no) = upper(v) AND id <> p_member) THEN RAISE EXCEPTION 'Membership number already used'; END IF;
  UPDATE public.profiles SET member_no = v WHERE id = p_member;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_member_no(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_member_no(uuid,text) TO authenticated, service_role;