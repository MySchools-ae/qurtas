CREATE OR REPLACE FUNCTION public.geography_media_sync_trigger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.site_media WHERE source_table = TG_TABLE_NAME AND source_id = OLD.id;
    RETURN OLD;
  END IF;
  r := to_jsonb(NEW);
  IF TG_TABLE_NAME = 'countries' THEN
    PERFORM public.sync_geography_media('countries', NEW.id, NEW.name_en, jsonb_build_object(
      'flag_image', jsonb_build_object('url', r->>'flag_image', 'label', 'Flag', 'kind', 'image'),
      'animated_flag', jsonb_build_object('url', r->>'animated_flag', 'label', 'Animated-Flag', 'kind', 'image'),
      'emblem', jsonb_build_object('url', r->>'emblem', 'label', 'Emblem', 'kind', 'image'),
      'map_image', jsonb_build_object('url', r->>'map_image', 'label', 'Map', 'kind', 'image'),
      'national_anthem_audio', jsonb_build_object('url', r->>'national_anthem_audio', 'label', 'Anthem', 'kind', 'audio'),
      'currency_icon', jsonb_build_object('url', r->>'currency_icon', 'label', 'Currency-Icon', 'kind', 'image')));
  ELSE
    PERFORM public.sync_geography_media('continents', NEW.id, NEW.name_en, jsonb_build_object(
      'image', jsonb_build_object('url', r->>'image', 'label', 'Image', 'kind', 'image')));
  END IF;
  RETURN NEW;
END $$;
DROP FUNCTION public.sync_country_media(public.countries);
DROP FUNCTION public.sync_continent_media(public.continents);