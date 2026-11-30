import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Globe2, Search, ArrowUpLeft, Map } from "lucide-react";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { pageItems, visibleCountry } from "@/lib/geography";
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
  return (
    <Shell active="atlas" publicView>
      <div className="mb-8 border-b pb-8">
        <span className="mb-3 block text-sm text-gold">بلدان · عملات · تاريخ</span>
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <h1 className="font-display text-5xl">قرطاس</h1>
            <h2 className="mt-3 text-2xl font-bold">موسوعة العملات الورقية العالمية</h2>
          </div>
          <Globe2 className="size-20 text-primary/40" />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold">القارات والتجمعات</h2>
        <Button asChild variant="outline">
          <Link to="/countries">
            إدارة البلدان
            <ArrowUpLeft />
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
            <span className="text-base font-bold">{c.name_ar}</span>
            <span className="text-xs text-muted-foreground">{c.name_en}</span>
            <span className="mt-2 text-xs text-gold">
              {data.links.filter((l) => l.continent_id === c.id).length} بلد
            </span>
          </Button>
        ))}
      </div>
      <section className="mt-10 border-t pt-7">
        <h2 className="mb-5 text-xl font-bold">
          {continent ? data.continents.find((c) => c.id === continent)?.name_ar : "بلدان العالم"}
        </h2>
        <div className="relative">
          <Search className="absolute right-3 top-3 size-4 text-muted-foreground" />
          <Input
            className="pr-10"
            placeholder="ابحث باسم البلد..."
            aria-label="البحث عن بلد"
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
              className="h-auto flex-col items-start whitespace-normal p-5 text-right"
              key={c.id}
              onClick={() => setDetail(detail === c.id ? null : c.id)}
            >
              {c.flag_image ? (
                <img
                  src={c.flag_image}
                  alt={`علم ${c.name_ar}`}
                  className="mb-2 h-10 w-16 object-contain"
                />
              ) : (
                <Globe2 className="mb-2 text-primary" />
              )}
              <span className="text-lg font-bold">{c.name_ar}</span>
              <span className="text-muted-foreground">{c.name_en}</span>
              <span className="mt-3 flex items-center gap-2 text-gold">
                {c.currency_icon ? (
                  <img src={c.currency_icon} alt="أيقونة العملة" className="h-[1.3em] w-auto" />
                ) : (
                  c.currency_code
                )}
                {c.currency_name_ar}
              </span>
            </Button>
          ))}
        </div>
        {selected && (
          <article className="mt-6 border-y py-6">
            <h3 className="text-2xl font-bold">{selected.name_ar}</h3>
            <p className="my-3">{selected.political_name_ar}</p>
            <p className="leading-relaxed">{selected.about_ar}</p>
            <dl className="my-4 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">العاصمة</dt>
                <dd>{selected.capital_ar || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">العملة</dt>
                <dd>
                  {selected.currency_name_ar || "—"} · {selected.currency_code}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">اليوم الوطني</dt>
                <dd>{selected.national_day || "—"}</dd>
              </div>
            </dl>
            {selected.map_image && (
              <img
                src={selected.map_image}
                alt={`خريطة ${selected.name_ar}`}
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
            <p>{search ? "لا توجد بلدان مطابقة للبحث" : "لم تُضف بلدان لهذا القسم بعد"}</p>
          </div>
        )}
        <Pagination page={page} total={countries.length} onChange={setPage} />
      </section>
    </Shell>
  );
}
