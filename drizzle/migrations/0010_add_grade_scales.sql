ALTER TABLE public.souq_grades
  ADD COLUMN pmg_scale text NOT NULL DEFAULT '',
  ADD COLUMN qurtas_scale text NOT NULL DEFAULT '';

COMMENT ON COLUMN public.souq_grades.pmg_scale IS 'PMG scale assessment shown with the market grade';
COMMENT ON COLUMN public.souq_grades.qurtas_scale IS 'Qurtas scale assessment shown with the market grade';