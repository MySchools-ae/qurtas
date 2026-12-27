CREATE TABLE public.login_failures (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  identifier text NOT NULL CHECK (char_length(identifier) BETWEEN 1 AND 255),
  method text NOT NULL CHECK (method IN ('email', 'member_no')),
  reason text NOT NULL CHECK (reason IN ('unregistered_email', 'unregistered_member_no', 'wrong_password', 'unconfirmed', 'disabled')),
  member_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  attempts integer NOT NULL DEFAULT 1,
  first_at timestamptz NOT NULL DEFAULT now(),
  last_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX login_failures_identifier_reason_key ON public.login_failures (lower(identifier), reason);
CREATE INDEX login_failures_last_at_idx ON public.login_failures (last_at DESC);
CREATE INDEX login_failures_member_id_idx ON public.login_failures (member_id);

GRANT SELECT, DELETE ON public.login_failures TO authenticated;
GRANT ALL ON public.login_failures TO service_role;

ALTER TABLE public.login_failures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read login failures" ON public.login_failures
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins delete login failures" ON public.login_failures
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Records one failed sign-in. The password is never passed in or stored.
CREATE FUNCTION public.record_login_failure(p_identifier text, p_method text, p_reason text, p_member uuid)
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