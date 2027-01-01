CREATE TABLE public.member_album_items (
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note_id bigint NOT NULL REFERENCES public.qurtapedias(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 9999),
  condition text NOT NULL DEFAULT '' CHECK (condition IN ('', 'uncirculated', 'circulated')),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, note_id)
);
CREATE INDEX member_album_items_note_idx ON public.member_album_items (note_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_album_items TO authenticated;
GRANT ALL ON public.member_album_items TO service_role;

ALTER TABLE public.member_album_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY member_album_read ON public.member_album_items FOR SELECT TO authenticated
USING (
  (member_id = (SELECT auth.uid())
    AND (SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.approved_at IS NOT NULL AND p.disabled_at IS NULL)))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);
CREATE POLICY member_album_insert ON public.member_album_items FOR INSERT TO authenticated
WITH CHECK (
  member_id = (SELECT auth.uid())
  AND (SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.approved_at IS NOT NULL AND p.disabled_at IS NULL))
);
CREATE POLICY member_album_update ON public.member_album_items FOR UPDATE TO authenticated
USING (
  member_id = (SELECT auth.uid())
  AND (SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.approved_at IS NOT NULL AND p.disabled_at IS NULL))
)
WITH CHECK (
  member_id = (SELECT auth.uid())
  AND (SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.approved_at IS NOT NULL AND p.disabled_at IS NULL))
);
CREATE POLICY member_album_delete ON public.member_album_items FOR DELETE TO authenticated
USING (
  member_id = (SELECT auth.uid())
  AND (SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.approved_at IS NOT NULL AND p.disabled_at IS NULL))
);

-- Admin overview: one row per member who has at least one visible banknote in the album.
CREATE FUNCTION public.admin_album_summary(p_search text, p_note bigint, p_limit integer, p_offset integer)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE result jsonb; s text := btrim(coalesce(p_search, ''));
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  WITH visible AS (
    SELECT a.member_id, a.note_id, a.quantity, a.created_at, q.country_id
    FROM public.member_album_items a
    JOIN public.qurtapedias q ON q.id = a.note_id AND q.published AND q.deleted_at IS NULL
  ), agg AS (
    SELECT v.member_id,
      count(*)::int AS notes,
      sum(v.quantity)::int AS pieces,
      count(DISTINCT v.country_id)::int AS countries,
      max(v.created_at) AS last_added,
      coalesce(max(v.quantity) FILTER (WHERE v.note_id = p_note), 0)::int AS note_quantity
    FROM visible v GROUP BY v.member_id
  ), rows AS (
    SELECT p.id, p.member_no, p.full_name, p.email, p.tier_level, g.notes, g.pieces, g.countries, g.last_added, g.note_quantity
    FROM agg g JOIN public.profiles p ON p.id = g.member_id
    WHERE (p_note IS NULL OR g.note_quantity > 0)
      AND (s = '' OR p.member_no ILIKE '%' || s || '%' OR p.full_name ILIKE '%' || s || '%' OR p.email ILIKE '%' || s || '%')
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM rows),
    'rows', coalesce((SELECT jsonb_agg(to_jsonb(r)) FROM (
      SELECT * FROM rows ORDER BY (CASE WHEN p_note IS NULL THEN notes ELSE note_quantity END) DESC, member_no
      LIMIT least(greatest(coalesce(p_limit, 25), 1), 100) OFFSET greatest(coalesce(p_offset, 0), 0)
    ) r), '[]'::jsonb)
  ) INTO result;
  RETURN result;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_album_summary(text, bigint, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_album_summary(text, bigint, integer, integer) TO authenticated, service_role;