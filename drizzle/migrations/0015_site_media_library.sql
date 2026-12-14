CREATE TABLE public.site_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot text UNIQUE,
  file_name text NOT NULL,
  kind text NOT NULL,
  path text NOT NULL UNIQUE,
  content_type text NOT NULL DEFAULT '',
  size bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT site_media_kind CHECK (kind IN ('image','audio'))
);
CREATE UNIQUE INDEX site_media_file_name_key ON public.site_media (lower(file_name));
GRANT SELECT ON public.site_media TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_media TO authenticated;
GRANT ALL ON public.site_media TO service_role;
ALTER TABLE public.site_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_media_read ON public.site_media FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY site_media_insert ON public.site_media FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY site_media_update ON public.site_media FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY site_media_delete ON public.site_media FOR DELETE TO authenticated USING (slot IS NULL AND (select public.has_role((select auth.uid()),'admin')));
CREATE TRIGGER site_media_updated BEFORE UPDATE ON public.site_media FOR EACH ROW EXECUTE FUNCTION public.touch_updated();
CREATE POLICY site_media_files_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id='site-media');
CREATE POLICY site_media_files_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='site-media' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY site_media_files_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='site-media' AND public.has_role(auth.uid(),'admin')) WITH CHECK (bucket_id='site-media' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY site_media_files_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='site-media' AND public.has_role(auth.uid(),'admin'));
INSERT INTO public.site_media (slot, file_name, kind, path, content_type) VALUES ('logo', 'logo.png', 'image', 'logo.png', 'image/png');