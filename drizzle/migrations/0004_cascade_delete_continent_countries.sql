ALTER TABLE public.continent_countries
  DROP CONSTRAINT continent_countries_country_id_fkey,
  ADD CONSTRAINT continent_countries_country_id_fkey
    FOREIGN KEY (country_id) REFERENCES public.countries(id) ON DELETE CASCADE;

ALTER TABLE public.continent_countries
  DROP CONSTRAINT continent_countries_continent_id_fkey,
  ADD CONSTRAINT continent_countries_continent_id_fkey
    FOREIGN KEY (continent_id) REFERENCES public.continents(id) ON DELETE CASCADE;