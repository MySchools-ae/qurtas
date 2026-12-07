import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search, Image } from "lucide-react";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { countryName, pageItems } from "@/lib/geography";
import { sortNotesByPickId } from "@/lib/qurtapedia";
import { countriesForContinent } from "@/lib/home";
import { Shell } from "@/components/geography/shell";
import { CountrySelect } from "@/components/geography/country-select";
import { CountryIdentityBadges } from "@/components/geography/country-identity-badges";
import { Pagination } from "@/components/geography/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
function optionalPositiveInteger(value: unknown): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export const Route = createFileRoute("/qurtapedia/")({
  validateSearch: (search) => {
    const country = optionalPositiveInteger(search["country"]);
    const continent = optionalPositiveInteger(search["continent"]);
    return { ...(country ? { country } : {}), ...(continent ? { continent } : {}) };
  },
  head: () => ({
    meta: [
      { title: "موسوعة قرطاس | QurtaPedia" },
      { name: "description", content: "تصفح العملات الورقية حسب البلد وسنة الإصدار ومرجع Pick." },
      { property: "og:title", content: "موسوعة قرطاس | QurtaPedia" },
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
  const { lang, t, pick } = useLang();
  const initialSearch = Route.useSearch();
  const navigate = useNavigate({ from: "/qurtapedia/" });
  const [search, setSearch] = useState(""),
    [country, setCountry] = useState(initialSearch.country ? String(initialSearch.country) : ""),
    [continent, setContinent] = useState(
      initialSearch.continent ? String(initialSearch.continent) : "",
    ),
    [year, setYear] = useState(""),
    [page, setPage] = useState(1);
  useEffect(() => {
    setCountry(initialSearch.country ? String(initialSearch.country) : "");
    setContinent(initialSearch.continent ? String(initialSearch.continent) : "");
    setPage(1);
  }, [initialSearch.country, initialSearch.continent]);
  const selectedCountry = country
    ? geography.countries.find((c) => c.id === Number(country))
    : undefined;
  const countryNotesCount = selectedCountry
    ? notes.filter((n) => n.country_id === selectedCountry.id).length
    : 0;
  const filteredRows = notes.filter(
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
  const rows = selectedCountry ? sortNotesByPickId(filteredRows) : filteredRows;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 25)));
  const filteredCountries = countriesForContinent(
    geography.countries,
    geography.links,
    continent ? Number(continent) : null,
  );
  function syncRouteSearch(nextCountry: string, nextContinent: string) {
    const c = optionalPositiveInteger(nextCountry);
    const cont = optionalPositiveInteger(nextContinent);
    void navigate({
      search: { ...(c ? { country: c } : {}), ...(cont ? { continent: cont } : {}) },
      replace: true,
    });
  }
  return (
    <Shell active="public-qurtapedia" publicView>
      <h1 className="text-3xl font-bold">{t("موسوعة قرطاس", "QurtaPedia")}</h1>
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
            const nextContinent = e.target.value;
            setContinent(nextContinent);
            setCountry("");
            setPage(1);
            syncRouteSearch("", nextContinent);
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
            syncRouteSearch(next, continent);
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
      {selectedCountry && (
        <section className="country-identity-card mt-6" data-testid="country-identity-card">
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold text-gold">
              {pick(selectedCountry.political_name_ar, selectedCountry.political_name_en) ||
                countryName(selectedCountry, lang)}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {countryNotesCount
                ? t(
                    `${countryNotesCount} عملة ورقية منشورة · مرتبة حسب Pick ID`,
                    `${countryNotesCount} published banknotes · sorted by Pick ID`,
                  )
                : t(
                    "لم تُنشر عملات ورقية لهذا البلد بعد",
                    "No published banknotes for this country yet",
                  )}
            </p>
          </div>
          <CountryIdentityBadges
            country={selectedCountry}
            continents={geography.continents}
            links={geography.links}
            notesCount={countryNotesCount}
            flagHeight={60}
          />
        </section>
      )}
      <Pagination total={rows.length} page={current} onChange={setPage} />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {pageItems(rows, current).map((n) => (
          <article key={n.id} className="overflow-hidden rounded-md border bg-card">
            <Link to="/qurtapedia/$slug" params={{ slug: n.slug }} className="block">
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
          {selectedCountry && !search.trim() && !year.trim()
            ? t(
                "لم تُنشر عملات ورقية لهذا البلد بعد",
                "No published banknotes for this country yet",
              )
            : t("لا توجد عملات منشورة مطابقة", "No matching published banknotes")}
        </p>
      )}
      <Pagination total={rows.length} page={current} onChange={setPage} />
      <Button asChild variant="outline">
        <Link to="/">{t("البلدان والقارات", "Countries & Continents")}</Link>
      </Button>
    </Shell>
  );
}
