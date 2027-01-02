CREATE TABLE public.qurtapedia_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id bigint NOT NULL REFERENCES public.qurtapedias(id) ON DELETE CASCADE,
  member_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  device_id uuid NOT NULL,
  stars integer NOT NULL CHECK (stars BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX qurtapedia_ratings_note_device_unique
  ON public.qurtapedia_ratings (note_id, device_id);
CREATE UNIQUE INDEX qurtapedia_ratings_note_member_unique
  ON public.qurtapedia_ratings (note_id, member_id)
  WHERE member_id IS NOT NULL;

GRANT ALL ON public.qurtapedia_ratings TO service_role;
ALTER TABLE public.qurtapedia_ratings ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.qurtapedia_rating_overview(p_device uuid, p_member uuid, p_notes bigint[])
RETURNS TABLE (
  note_id bigint,
  average numeric,
  ratings integer,
  my_stars integer,
  device_rated boolean,
  member_rated boolean
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    q.id,
    COALESCE(ROUND(AVG(r.stars)::numeric, 2), 0)::numeric AS average,
    COUNT(r.id)::integer AS ratings,
    COALESCE(own_member.stars, own_device.stars) AS my_stars,
    (own_device.id IS NOT NULL) AS device_rated,
    (own_member.id IS NOT NULL) AS member_rated
  FROM public.qurtapedias q
  LEFT JOIN public.qurtapedia_ratings r ON r.note_id = q.id
  LEFT JOIN LATERAL (
    SELECT x.id, x.stars
    FROM public.qurtapedia_ratings x
    WHERE x.note_id = q.id AND x.device_id = p_device
    LIMIT 1
  ) own_device ON TRUE
  LEFT JOIN LATERAL (
    SELECT x.id, x.stars
    FROM public.qurtapedia_ratings x
    WHERE x.note_id = q.id AND p_member IS NOT NULL AND x.member_id = p_member
    LIMIT 1
  ) own_member ON TRUE
  WHERE q.published AND q.deleted_at IS NULL AND q.id = ANY(p_notes)
  GROUP BY q.id, own_device.id, own_device.stars, own_member.id, own_member.stars;
$$;

REVOKE EXECUTE ON FUNCTION public.qurtapedia_rating_overview(uuid, uuid, bigint[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qurtapedia_rating_overview(uuid, uuid, bigint[]) TO service_role;