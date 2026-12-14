ALTER TABLE public.site_media
  ADD COLUMN bucket text NOT NULL DEFAULT 'site-media',
  ADD COLUMN source_table text,
  ADD COLUMN source_id integer,
  ADD COLUMN source_field text;
CREATE UNIQUE INDEX site_media_source_key ON public.site_media (source_table, source_id, source_field) WHERE source_table IS NOT NULL;

CREATE POLICY geography_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id='geography-media' AND public.has_role(auth.uid(),'admin'))
  WITH CHECK (bucket_id='geography-media' AND public.has_role(auth.uid(),'admin'));

CREATE FUNCTION public.sync_geography_media(p_table text, p_id integer, p_name text, p_fields jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  f record; m text[]; v_base text; v_name text; v_meta jsonb; v_row public.site_media;
BEGIN
  v_base := coalesce(
    nullif(regexp_replace(regexp_replace(trim(coalesce(p_name,'')), '[^A-Za-z0-9]+', '-', 'g'), '^-+|-+$', '', 'g'), ''),
    'Item-' || p_id);
  FOR f IN SELECT key, value->>'url' AS url, value->>'label' AS label, value->>'kind' AS kind FROM jsonb_each(p_fields) LOOP
    m := regexp_match(coalesce(f.url,''), '/storage/v1/object/public/([^/?#]+)/([^?#]+)');
    IF m IS NULL THEN
      DELETE FROM public.site_media WHERE source_table = p_table AND source_id = p_id AND source_field = f.key;
      CONTINUE;
    END IF;
    v_name := v_base || '-' || f.label;
    IF EXISTS (
      SELECT 1 FROM public.site_media s WHERE lower(s.file_name) = lower(v_name)
        AND NOT (s.source_table IS NOT DISTINCT FROM p_table AND s.source_id IS NOT DISTINCT FROM p_id AND s.source_field IS NOT DISTINCT FROM f.key)
    ) THEN
      v_name := v_name || '-' || p_id;
    END IF;
    SELECT * INTO v_row FROM public.site_media WHERE source_table = p_table AND source_id = p_id AND source_field = f.key;
    BEGIN
      IF v_row.id IS NULL THEN
        SELECT metadata INTO v_meta FROM storage.objects WHERE bucket_id = m[1] AND name = m[2];
        INSERT INTO public.site_media (file_name, kind, bucket, path, content_type, size, source_table, source_id, source_field)
        VALUES (v_name, f.kind, m[1], m[2], coalesce(v_meta->>'mimetype',''), coalesce((v_meta->>'size')::bigint, 0), p_table, p_id, f.key)
        ON CONFLICT DO NOTHING;
      ELSIF v_row.bucket <> m[1] OR v_row.path <> m[2] THEN
        SELECT metadata INTO v_meta FROM storage.objects WHERE bucket_id = m[1] AND name = m[2];
        UPDATE public.site_media SET file_name = v_name, bucket = m[1], path = m[2],
          content_type = coalesce(v_meta->>'mimetype',''), size = coalesce((v_meta->>'size')::bigint, 0)
        WHERE id = v_row.id;
      ELSIF v_row.file_name <> v_name THEN
        UPDATE public.site_media SET file_name = v_name WHERE id = v_row.id;
      END IF;
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
  END LOOP;
END $$;

CREATE FUNCTION public.sync_country_media(c public.countries)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT public.sync_geography_media('countries', c.id, c.name_en, jsonb_build_object(
    'flag_image', jsonb_build_object('url', c.flag_image, 'label', 'Flag', 'kind', 'image'),
    'animated_flag', jsonb_build_object('url', c.animated_flag, 'label', 'Animated-Flag', 'kind', 'image'),
    'emblem', jsonb_build_object('url', c.emblem, 'label', 'Emblem', 'kind', 'image'),
    'map_image', jsonb_build_object('url', c.map_image, 'label', 'Map', 'kind', 'image'),
    'national_anthem_audio', jsonb_build_object('url', c.national_anthem_audio, 'label', 'Anthem', 'kind', 'audio'),
    'currency_icon', jsonb_build_object('url', c.currency_icon, 'label', 'Currency-Icon', 'kind', 'image')));
$$;

CREATE FUNCTION public.sync_continent_media(c public.continents)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT public.sync_geography_media('continents', c.id, c.name_en, jsonb_build_object(
    'image', jsonb_build_object('url', c.image, 'label', 'Image', 'kind', 'image')));
$$;

CREATE FUNCTION public.geography_media_sync_trigger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.site_media WHERE source_table = TG_TABLE_NAME AND source_id = OLD.id;
    RETURN OLD;
  END IF;
  IF TG_TABLE_NAME = 'countries' THEN PERFORM public.sync_country_media(NEW);
  ELSE PERFORM public.sync_continent_media(NEW);
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER countries_media_sync AFTER INSERT OR UPDATE ON public.countries
  FOR EACH ROW WHEN (pg_trigger_depth() = 0) EXECUTE FUNCTION public.geography_media_sync_trigger();
CREATE TRIGGER countries_media_unlink AFTER DELETE ON public.countries
  FOR EACH ROW EXECUTE FUNCTION public.geography_media_sync_trigger();
CREATE TRIGGER continents_media_sync AFTER INSERT OR UPDATE ON public.continents
  FOR EACH ROW WHEN (pg_trigger_depth() = 0) EXECUTE FUNCTION public.geography_media_sync_trigger();
CREATE TRIGGER continents_media_unlink AFTER DELETE ON public.continents
  FOR EACH ROW EXECUTE FUNCTION public.geography_media_sync_trigger();

-- A file replaced in the library keeps its place; the owner's link gets a new version so caches drop the old copy.
CREATE FUNCTION public.site_media_push_link()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF pg_trigger_depth() <> 1 OR NEW.source_table IS NULL OR NEW.source_table NOT IN ('countries','continents') THEN
    RETURN NEW;
  END IF;
  EXECUTE format(
    'UPDATE public.%I SET %I = regexp_replace(%I, ''[?#].*$'', '''') || ''?v='' || $1 WHERE id = $2 AND position($3 in %I) > 0',
    NEW.source_table, NEW.source_field, NEW.source_field, NEW.source_field)
  USING (extract(epoch from NEW.updated_at) * 1000)::bigint::text, NEW.source_id, '/' || NEW.bucket || '/' || NEW.path;
  RETURN NEW;
END $$;
CREATE TRIGGER site_media_push_link AFTER UPDATE OF size, content_type ON public.site_media
  FOR EACH ROW EXECUTE FUNCTION public.site_media_push_link();

REVOKE ALL ON FUNCTION public.sync_geography_media(text, integer, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_country_media(public.countries) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_continent_media(public.continents) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.geography_media_sync_trigger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.site_media_push_link() FROM PUBLIC, anon, authenticated;

SELECT public.sync_country_media(c) FROM public.countries c;
SELECT public.sync_continent_media(c) FROM public.continents c;