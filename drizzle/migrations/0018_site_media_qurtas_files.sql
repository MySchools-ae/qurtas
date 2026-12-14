CREATE FUNCTION public.sync_qurtas_media(p_table text, p_id bigint, p_name text, p_front text, p_back text, p_extra jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_fields jsonb;
  v_count integer := CASE WHEN jsonb_typeof(p_extra) = 'array' THEN jsonb_array_length(p_extra) ELSE 0 END;
BEGIN
  v_fields := jsonb_build_object(
    'front_face', jsonb_build_object('url', p_front, 'label', 'Front', 'kind', 'image'),
    'back_face', jsonb_build_object('url', p_back, 'label', 'Back', 'kind', 'image'));
  IF v_count > 0 THEN
    v_fields := v_fields || coalesce((
      SELECT jsonb_object_agg('additional_images:' || (e.ord - 1),
        jsonb_build_object('url', e.value->>'url', 'label', 'Extra-' || e.ord, 'kind', 'image'))
      FROM jsonb_array_elements(p_extra) WITH ORDINALITY AS e(value, ord)), '{}'::jsonb);
  END IF;
  DELETE FROM public.site_media
  WHERE source_table = p_table AND source_id = p_id::integer
    AND source_field LIKE 'additional_images:%'
    AND split_part(source_field, ':', 2)::integer >= v_count;
  PERFORM public.sync_geography_media(p_table, p_id::integer, p_name, v_fields);
END $$;

CREATE FUNCTION public.qurtas_media_sync_trigger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.site_media WHERE source_table = TG_TABLE_NAME AND source_id = OLD.id::integer;
    RETURN OLD;
  END IF;
  IF TG_TABLE_NAME = 'qurtapedias' THEN
    PERFORM public.sync_qurtas_media('qurtapedias', NEW.id, NEW.q_id, NEW.front_face, NEW.back_face, NEW.additional_images);
  ELSE
    PERFORM public.sync_qurtas_media('souq_items', NEW.id, 'Souq-' || NEW.order_code, NEW.front_face, NEW.back_face, NEW.additional_images);
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER qurtapedias_media_sync AFTER INSERT OR UPDATE ON public.qurtapedias
  FOR EACH ROW WHEN (pg_trigger_depth() = 0) EXECUTE FUNCTION public.qurtas_media_sync_trigger();
CREATE TRIGGER qurtapedias_media_unlink AFTER DELETE ON public.qurtapedias
  FOR EACH ROW EXECUTE FUNCTION public.qurtas_media_sync_trigger();
CREATE TRIGGER souq_items_media_sync AFTER INSERT OR UPDATE ON public.souq_items
  FOR EACH ROW WHEN (pg_trigger_depth() = 0) EXECUTE FUNCTION public.qurtas_media_sync_trigger();
CREATE TRIGGER souq_items_media_unlink AFTER DELETE ON public.souq_items
  FOR EACH ROW EXECUTE FUNCTION public.qurtas_media_sync_trigger();

REVOKE ALL ON FUNCTION public.sync_qurtas_media(text, bigint, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qurtas_media_sync_trigger() FROM PUBLIC, anon, authenticated;

-- The library list now includes images of unpublished records: visitors read identity slots only.
DROP POLICY site_media_read ON public.site_media;
CREATE POLICY site_media_read_public ON public.site_media FOR SELECT TO anon USING (slot IS NOT NULL);
CREATE POLICY site_media_read ON public.site_media FOR SELECT TO authenticated
  USING (slot IS NOT NULL OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

SELECT public.sync_qurtas_media('qurtapedias', q.id, q.q_id, q.front_face, q.back_face, q.additional_images) FROM public.qurtapedias q;
SELECT public.sync_qurtas_media('souq_items', s.id, 'Souq-' || s.order_code, s.front_face, s.back_face, s.additional_images) FROM public.souq_items s;