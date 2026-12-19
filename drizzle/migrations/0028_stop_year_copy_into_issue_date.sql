CREATE OR REPLACE FUNCTION public.validate_qurtapedia()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_code text;
BEGIN
  v_code := COALESCE(NULLIF(btrim(NEW.country_code_ext), ''), NEW.country_code);
  IF v_code IS NULL OR v_code !~ '^[A-Z]{2,8}$' THEN
    RAISE EXCEPTION 'Country code must be 2 to 8 uppercase letters';
  END IF;
  NEW.country_code_ext := v_code;
  NEW.country_code := left(v_code, 3);
  IF NEW.year_released < 1000 OR NEW.year_released > 9999 THEN
    RAISE EXCEPTION 'Issue year must have four digits';
  END IF;
  -- The issue date is never a copy of the issue year: a bare repeat of the year is stored empty.
  IF NEW.date_released IS NULL AND btrim(COALESCE(NEW.date_released_text, '')) = NEW.year_released::text THEN
    NEW.date_released_text := '';
  END IF;
  IF btrim(NEW.q_id)='' OR btrim(NEW.pick_id)='' OR btrim(NEW.denomination)='' OR btrim(NEW.slug)='' THEN
    RAISE EXCEPTION 'Required identification fields are missing';
  END IF;
  IF jsonb_typeof(NEW.additional_images) <> 'array' THEN
    RAISE EXCEPTION 'Images must be an array';
  END IF;
  NEW.updated_at=now();
  RETURN NEW;
END;
$function$;