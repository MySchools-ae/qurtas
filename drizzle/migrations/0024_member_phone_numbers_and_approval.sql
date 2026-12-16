ALTER TABLE public.profiles ADD COLUMN approved_at timestamptz;
UPDATE public.profiles SET approved_at = joined_at WHERE approved_at IS NULL;

-- Sequence numbers skip any number a phone-based membership number already took.
CREATE OR REPLACE FUNCTION public.next_member_no() RETURNS text
LANGUAGE plpgsql SET search_path=public AS $$
DECLARE v text;
BEGIN
  LOOP
    v := '971' || lpad(nextval('public.member_no_seq')::text, 4, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE member_no = v);
  END LOOP;
  RETURN v;
END $$;

-- Country code padded to three digits, then the last four phone digits; a taken number
-- drops the last digit and uses the four before it, repeating until a free number is found.
CREATE FUNCTION public.member_no_from_phone(p_dial text, p_phone text) RETURNS text
LANGUAGE plpgsql SET search_path=public AS $$
DECLARE v_dial text := regexp_replace(coalesce(p_dial,''), '\D', '', 'g');
  v_digits text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
  v_len integer := char_length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'));
  v_prefix text; v_no text; i integer;
BEGIN
  IF v_dial = '' OR char_length(v_dial) > 4 OR v_len < 4 OR v_len > 15 THEN RETURN public.next_member_no(); END IF;
  v_prefix := left(rpad(v_dial, 3, '0'), 3);
  FOR i IN 0..(v_len - 4) LOOP
    v_no := v_prefix || substr(v_digits, v_len - 3 - i, 4);
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE member_no = v_no) THEN RETURN v_no; END IF;
  END LOOP;
  FOR i IN 0..9999 LOOP
    v_no := v_prefix || lpad(i::text, 4, '0');
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE member_no = v_no) THEN RETURN v_no; END IF;
  END LOOP;
  RETURN public.next_member_no();
END $$;

CREATE OR REPLACE FUNCTION public.handle_new_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  BEGIN
    INSERT INTO public.profiles(id, member_no, email, full_name, phone)
    VALUES (NEW.id,
      public.member_no_from_phone(NEW.raw_user_meta_data->>'dial_code', NEW.raw_user_meta_data->>'phone_national'),
      coalesce(NEW.email,''),
      left(btrim(coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '')), 120),
      left(btrim(coalesce(NEW.raw_user_meta_data->>'phone','')), 30))
    ON CONFLICT (id) DO NOTHING;
    IF FOUND THEN INSERT INTO public.member_events(member_id, kind, to_level) VALUES (NEW.id, 'joined', 1); END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'member profile not created: %', SQLERRM;
  END;
  RETURN NEW;
END $$;

CREATE FUNCTION public.admin_approve_member(p_member uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_level integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  UPDATE public.profiles SET approved_at = now() WHERE id = p_member AND approved_at IS NULL RETURNING tier_level INTO v_level;
  IF FOUND THEN
    INSERT INTO public.member_events(member_id, kind, from_level, to_level) VALUES (p_member, 'approved', v_level, v_level);
  END IF;
END $$;

-- A member awaiting approval can read their record but not change it.
ALTER POLICY profiles_update_own ON public.profiles
  USING (id = (select auth.uid()) AND approved_at IS NOT NULL)
  WITH CHECK (id = (select auth.uid()) AND approved_at IS NOT NULL);

REVOKE EXECUTE ON FUNCTION public.member_no_from_phone(text,text), public.next_member_no(), public.handle_new_member() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.member_no_from_phone(text,text), public.next_member_no() TO service_role;
REVOKE EXECUTE ON FUNCTION public.admin_approve_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_approve_member(uuid) TO authenticated, service_role;