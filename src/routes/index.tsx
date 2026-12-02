import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Globe2, Search, ArrowUpLeft, ArrowUpRight, Map } from "lucide-react";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { pageItems, visibleCountry } from "@/lib/geography";
import { formatIsoToDmy } from "@/lib/date";
import { useLang } from "@/lib/i18n";
import { Shell } from "@/components/geography/shell";
import { Pagination } from "@/components/geography/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "قرطاس | موسوعة العملات الورقية العالمية" },
      { name: "description", content: "اكتشف بلدان العالم وعملاتها الورقية في موسوعة قرطاس." },
      { property: "og:title", content: "قرطاس | موسوعة العملات الورقية العالمية" },
      { property: "og:description", content: "بلدان العالم وقاراته وعملاته الورقية في قرطاس." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicGeographyOptions),
  component: Index,
});
function Index() {
  const { data } = useSuspenseQuery(publicGeographyOptions);
  const { isAr, t, pick } = useLang();
  const NavArrow = isAr ? ArrowUpLeft : ArrowUpRight;
  const [search, setSearch] = useState("");
  const [continent, setContinent] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<number | null>(null);
  const countries = data.countries.filter(
    (c) =>
      visibleCountry(c) &&
      [c.name_ar, c.name_en, c.code].some((v) => v?.toLowerCase().includes(search.toLowerCase())) &&
      (!continent || data.links.some((l) => l.country_id === c.id && l.continent_id === continent)),
  );
  const selected = data.countries.find((c) => c.id === detail);
  const activeContinent = data.continents.find((c) => c.id === continent);
  return (
    <Shell active="atlas" publicView>
      <div className="mb-8 border-b pb-8">
        <span className="mb-3 block text-sm text-gold">
          {t("بلدان · عملات · تاريخ", "Countries · Currencies · History")}
        </span>
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <h1 className="font-display text-5xl">{t("قرطاس", "Qurtas")}</h1>
            <h2 className="mt-3 text-2xl font-bold">
              {t("موسوعة العملات الورقية العالمية", "World Banknotes Encyclopedia")}
            </h2>
            <Button asChild variant="outline" className="mt-5">
              <Link to="/banknotes">
                {t("تصفح العملات الورقية", "Browse Banknotes")}
                <NavArrow />
              </Link>
            </Button>
          </div>
          <Globe2 className="size-20 text-primary/40" />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold">{t("القارات والتجمعات", "Continents & Groups")}</h2>
        <Button asChild variant="outline">
          <Link to="/countries">
            {t("إدارة البلدان", "Manage Countries")}
            <NavArrow />
          </Link>
        </Button>
      </div>
      <div className="continent-grid mt-5">
        {data.continents.map((c) => (
          <Button
            key={c.id}
            variant="outline"
            className={`continent-tile ${continent === c.id ? "border-primary bg-accent" : ""}`}
            onClick={() => {
              setContinent(continent === c.id ? null : c.id);
              setDetail(null);
              setPage(1);
            }}
          >
            {c.image ? (
              <img src={c.image} alt="" className="size-10 object-contain" />
            ) : (
              <Map className="size-7 text-primary" />
            )}
            <span className="text-base font-bold">{pick(c.name_ar, c.name_en)}</span>
            <span className="text-xs text-muted-foreground">{isAr ? c.name_en : c.name_ar}</span>
            <span className="mt-2 text-xs text-gold">
              {data.links.filter((l) => l.continent_id === c.id).length} {t("بلد", "countries")}
            </span>
          </Button>
        ))}
      </div>
      <section className="mt-10 border-t pt-7">
        <h2 className="mb-5 text-xl font-bold">
          {activeContinent
            ? pick(activeContinent.name_ar, activeContinent.name_en)
            : t("بلدان العالم", "World Countries")}
        </h2>
        <div className="relative">
          <Search className="absolute start-3 top-3 size-4 text-muted-foreground" />
          <Input
            className="ps-10"
            placeholder={t("ابحث باسم البلد...", "Search by country name...")}
            aria-label={t("البحث عن بلد", "Search for a country")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Pagination page={page} total={countries.length} onChange={setPage} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems(countries, page).map((c) => (
            <Button
              variant="outline"
              className="h-auto flex-col items-start whitespace-normal p-5 text-start"
              key={c.id}
              onClick={() => setDetail(detail === c.id ? null : c.id)}
            >
              {c.flag_image ? (
                <img
                  src={c.flag_image}
                  alt={t(`علم ${c.name_ar}`, `Flag of ${pick(c.name_ar, c.name_en)}`)}
                  className="mb-2 h-10 w-16 object-contain"
                />
              ) : (
                <Globe2 className="mb-2 text-primary" />
              )}
              <span className="text-lg font-bold">{pick(c.name_ar, c.name_en)}</span>
              <span className="text-muted-foreground">{isAr ? c.name_en : c.name_ar}</span>
              <span className="mt-3 flex items-center gap-2 text-gold">
                {c.currency_icon ? (
                  <img
                    src={c.currency_icon}
                    alt={t("أيقونة العملة", "Currency icon")}
                    className="h-[1.3em] w-auto"
                  />
                ) : (
                  c.currency_code
                )}
                {pick(c.currency_name_ar, c.currency_name_en)}
              </span>
            </Button>
          ))}
        </div>
        {selected && (
          <article className="mt-6 border-y py-6">
            <h3 className="text-2xl font-bold">{pick(selected.name_ar, selected.name_en)}</h3>
            <p className="my-3">{pick(selected.political_name_ar, selected.political_name_en)}</p>
            <p className="leading-relaxed">{pick(selected.about_ar, selected.about_en)}</p>
            <dl className="my-4 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">{t("العاصمة", "Capital")}</dt>
                <dd>{pick(selected.capital_ar, selected.capital_en) || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t("العملة", "Currency")}</dt>
                <dd>
                  {pick(selected.currency_name_ar, selected.currency_name_en) || "—"} ·{" "}
                  {selected.currency_code}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t("اليوم الوطني", "National Day")}</dt>
                <dd>
                  {selected.national_day ? (
                    <span dir="ltr" className="inline-block">
                      {formatIsoToDmy(selected.national_day)}
                    </span>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
            </dl>
            {selected.map_image && (
              <img
                src={selected.map_image}
                alt={t(
                  `خريطة ${selected.name_ar}`,
                  `Map of ${pick(selected.name_ar, selected.name_en)}`,
                )}
                className="max-h-80 object-contain"
              />
            )}
            {selected.national_anthem_audio && (
              <audio src={selected.national_anthem_audio} controls />
            )}
          </article>
        )}
        {!countries.length && (
          <div className="py-12 text-center text-muted-foreground">
            <Globe2 className="mx-auto mb-4 size-10" />
            <p>
              {search
                ? t("لا توجد بلدان مطابقة للبحث", "No countries match your search")
                : t("لم تُضف بلدان لهذا القسم بعد", "No countries added to this section yet")}
            </p>
          </div>
        )}
        <Pagination page={page} total={countries.length} onChange={setPage} />
      </section>
    </Shell>
  );
}
