DROP POLICY "Admins read login failures" ON public.login_failures;
DROP POLICY "Admins delete login failures" ON public.login_failures;
CREATE POLICY "Admins read login failures" ON public.login_failures
  FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins delete login failures" ON public.login_failures
  FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE OR REPLACE FUNCTION public.record_login_failure(p_identifier text, p_method text, p_reason text, p_member uuid DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_identifier text := left(btrim(coalesce(p_identifier, '')), 255);
BEGIN
  IF v_identifier = '' THEN RETURN; END IF;
  DELETE FROM public.login_failures WHERE last_at < now() - interval '30 days';
  INSERT INTO public.login_failures (identifier, method, reason, member_id)
  VALUES (v_identifier, p_method, p_reason, p_member)
  ON CONFLICT (lower(identifier), reason) DO UPDATE
    SET attempts = public.login_failures.attempts + 1,
        last_at = now(),
        method = EXCLUDED.method,
        member_id = EXCLUDED.member_id;
  DELETE FROM public.login_failures
  WHERE id IN (SELECT id FROM public.login_failures ORDER BY last_at DESC, id DESC OFFSET 500);
END;
$$;
REVOKE ALL ON FUNCTION public.record_login_failure(text, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_login_failure(text, text, text, uuid) TO service_role;