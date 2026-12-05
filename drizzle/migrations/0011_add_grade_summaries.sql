ALTER TABLE public.souq_grades
  ADD COLUMN summary_ar text NOT NULL DEFAULT '',
  ADD COLUMN summary_en text NOT NULL DEFAULT '';

COMMENT ON COLUMN public.souq_grades.summary_ar IS 'Arabic grade summary shown on grade code hover';
COMMENT ON COLUMN public.souq_grades.summary_en IS 'English grade summary shown on grade code hover';