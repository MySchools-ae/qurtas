import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, Image } from "lucide-react";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { pageItems } from "@/lib/geography";
import { countriesForContinent } from "@/lib/home";
import { Shell } from "@/components/geography/shell";
import { CountrySelect } from "@/components/geography/country-select";
import { Pagination } from "@/components/geography/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
function optionalPositiveInteger(value: unknown): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export const Route = createFileRoute("/banknotes/")({
  validateSearch: (search) => {
    const country = optionalPositiveInteger(search["country"]);
    const continent = optionalPositiveInteger(search["continent"]);
    return { ...(country ? { country } : {}), ...(continent ? { continent } : {}) };
  },
  head: () => ({
    meta: [
      { title: "العملات الورقية | موسوعة قرطاس" },
      { name: "description", content: "تصفح العملات الورقية حسب البلد وسنة الإصدار ومرجع Pick." },
      { property: "og:title", content: "العملات الورقية | قرطاس" },
      { property: "og:description", content: "صور العملات الورقية ومواصفاتها وتاريخ إصداراتها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(publicNotesOptions),
      context.queryClient.ensureQueryData(publicGeographyOptions),
    ]);
  },
  component: Page,
});
function Page() {
  const { data: notes } = useSuspenseQuery(publicNotesOptions),
    { data: geography } = useSuspenseQuery(publicGeographyOptions);
  const { t, pick } = useLang();
  const initialSearch = Route.useSearch();
  const [search, setSearch] = useState(""),
    [country, setCountry] = useState(initialSearch.country ? String(initialSearch.country) : ""),
    [continent, setContinent] = useState(
      initialSearch.continent ? String(initialSearch.continent) : "",
    ),
    [year, setYear] = useState(""),
    [page, setPage] = useState(1);
  const rows = notes.filter(
    (n) =>
      (!country || n.country_id === Number(country)) &&
      (!continent ||
        geography.links.some(
          (link) => link.country_id === n.country_id && link.continent_id === Number(continent),
        )) &&
      (!year || n.year_released === Number(year)) &&
      [n.q_id, n.name_ar, n.name_en, n.pick_id, n.tags].some((v) =>
        v?.toLowerCase().includes(search.toLowerCase()),
      ),
  );
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 25)));
  const filteredCountries = countriesForContinent(
    geography.countries,
    geography.links,
    continent ? Number(continent) : null,
  );
  return (
    <Shell active="banknotes" publicView>
      <h1 className="text-3xl font-bold">{t("العملات الورقية", "Banknotes")}</h1>
      <div className="mt-7 flex flex-wrap gap-3 border-y py-4">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute start-3 top-3 size-4 text-muted-foreground" />
          <Input
            className="ps-10"
            aria-label={t("البحث في العملات", "Search banknotes")}
            value={search}
            placeholder={t("الاسم أو Q-ID أو Pick…", "Name, Q-ID or Pick…")}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="filter-control"
          aria-label={t("تصفية القارة", "Filter continent")}
          value={continent}
          onChange={(e) => {
            setContinent(e.target.value);
            setCountry("");
            setPage(1);
          }}
        >
          <option value="">{t("جميع القارات والتجمعات", "All continents & groups")}</option>
          {geography.continents.map((c) => (
            <option key={c.id} value={c.id}>
              {pick(c.name_ar, c.name_en)}
            </option>
          ))}
        </select>
        <CountrySelect
          variant="filter"
          className="min-w-48"
          ariaLabel={t("تصفية البلد", "Filter country")}
          allLabel={t("جميع البلدان", "All countries")}
          placeholder={t("جميع البلدان", "All countries")}
          searchPlaceholder={t("ابحث عن البلد…", "Search country…")}
          emptyLabel={t("لا توجد بلدان مطابقة", "No matching countries")}
          countries={filteredCountries}
          value={country}
          onChange={(next) => {
            setCountry(next);
            setPage(1);
          }}
        />
        <Input
          className="w-32"
          type="number"
          aria-label={t("تصفية السنة", "Filter year")}
          placeholder={t("السنة", "Year")}
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <Pagination total={rows.length} page={current} onChange={setPage} />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {pageItems(rows, current).map((n) => (
          <article key={n.id} className="overflow-hidden rounded-md border bg-card">
            <Link to="/banknotes/$slug" params={{ slug: n.slug }} className="block">
              {n.front_face ? (
                <img
                  src={n.front_face}
                  alt={n.q_id}
                  loading="lazy"
                  className="aspect-[2/1] w-full bg-muted object-contain p-3"
                />
              ) : (
                <div className="flex aspect-[2/1] items-center justify-center bg-muted">
                  <Image className="size-10 text-muted-foreground" />
                </div>
              )}
              <div className="space-y-2 p-4">
                <h2 className="text-lg font-bold">
                  {pick(n.name_ar, n.name_en) || `${n.denomination} ${pick(n.unit_ar, n.unit_en)}`}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {pick(
                    geography.countries.find((c) => c.id === n.country_id)?.name_ar,
                    geography.countries.find((c) => c.id === n.country_id)?.name_en,
                  )}{" "}
                  · {n.year_released}
                </p>
                <p className="break-all text-sm text-gold">
                  <span dir="ltr" className="inline-block">
                    {n.q_id}
                  </span>
                </p>
              </div>
            </Link>
          </article>
        ))}
      </div>
      {!rows.length && (
        <p className="py-16 text-center text-muted-foreground">
          {t("لا توجد عملات منشورة مطابقة", "No matching published banknotes")}
        </p>
      )}
      <Pagination total={rows.length} page={current} onChange={setPage} />
      <Button asChild variant="outline">
        <Link to="/">{t("البلدان والقارات", "Countries & Continents")}</Link>
      </Button>
    </Shell>
  );
}
