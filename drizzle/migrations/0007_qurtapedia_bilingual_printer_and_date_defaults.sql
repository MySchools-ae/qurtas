ALTER TABLE public.qurtapedias
  ADD COLUMN IF NOT EXISTS printer_en character varying,
  ADD COLUMN IF NOT EXISTS date_released_text character varying(20);

ALTER TABLE public.qurtapedias
  ALTER COLUMN material_ar SET DEFAULT 'ورقية',
  ALTER COLUMN material_en SET DEFAULT 'Paper',
  ALTER COLUMN issue_type SET DEFAULT 'Circulating';

UPDATE public.qurtapedias
SET date_released_text = COALESCE(to_char(date_released, 'DD/MM/YYYY'), year_released::text)
WHERE date_released_text IS NULL;