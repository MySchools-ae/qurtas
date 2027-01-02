import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Search, Image, LayoutGrid, Rows3, ShoppingCart } from "lucide-react";
import { publicSouqOptions } from "@/lib/souq.queries";
import { purchasableNoteIds } from "@/lib/souq";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
import {
  countryName,
  countrySearchNames,
  findCountryBySearch,
  pageItems,
  primaryContinentId,
} from "@/lib/geography";
import { matchesNoteFilters, sortNotesByPickId } from "@/lib/qurtapedia";
import { countriesForContinent } from "@/lib/home";
import { Shell } from "@/components/geography/shell";
import { CountrySelect } from "@/components/geography/country-select";
import { ContinentSelect } from "@/components/geography/continent-select";
import { CountryIdentityBadges } from "@/components/geography/country-identity-badges";
import { Pagination } from "@/components/geography/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { CardImages } from "@/components/qurtapedia/card-images";
import { AlbumToggle } from "@/components/album/album-toggle";
import { useAlbumIds } from "@/lib/album.queries";
import { NoteRating } from "@/components/qurtapedia/note-rating";
import { useNoteRatings } from "@/lib/note-ratings.queries";
function optionalPositiveInteger(value: unknown): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export const Route = createFileRoute("/qurtapedia/")({
  validateSearch: (search) => {
    const country = optionalPositiveInteger(search["country"]);
    const continent = optionalPositiveInteger(search["continent"]);
    return {
      ...(country ? { country } : {}),
      ...(continent ? { continent } : {}),
      ...(search["view"] === "table" ? { view: "table" as const } : {}),
    };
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
      context.queryClient.ensureQueryData(publicSouqOptions),
    ]);
  },
  component: Page,
});
function Page() {
  const { data: notes } = useSuspenseQuery(publicNotesOptions),
    { data: geography } = useSuspenseQuery(publicGeographyOptions),
    { data: market } = useSuspenseQuery(publicSouqOptions);
  const { lang, t, pick } = useLang();
  const inMarket = purchasableNoteIds(market.items);
  const { usable: albumUsable } = useAlbumIds();
  const initialSearch = Route.useSearch();
  const navigate = useNavigate({ from: "/qurtapedia/" });
  // A country always shows its continent; a group is used only when it has no continent.
  function continentFor(countryId: number | undefined, chosen: number | undefined): string {
    if (chosen) return String(chosen);
    const derived = countryId
      ? primaryContinentId(countryId, geography.continents, geography.links)
      : null;
    return derived ? String(derived) : "";
  }
  const pickedBySearch = useRef(false);
  const [activeImageNote, setActiveImageNote] = useState<number | null>(null);
  const [search, setSearch] = useState(""),
    [country, setCountry] = useState(initialSearch.country ? String(initialSearch.country) : ""),
    [continent, setContinent] = useState(
      continentFor(initialSearch.country, initialSearch.continent),
    ),
    [denomination, setDenomination] = useState(""),
    [yearFrom, setYearFrom] = useState(""),
    [yearTo, setYearTo] = useState(""),
    [page, setPage] = useState(1);
  useEffect(() => {
    setCountry(initialSearch.country ? String(initialSearch.country) : "");
    setContinent(continentFor(initialSearch.country, initialSearch.continent));
    setPage(1);
  }, [initialSearch.country, initialSearch.continent]);
  const selectedCountry = country
    ? geography.countries.find((c) => c.id === Number(country))
    : undefined;
  const countryNotesCount = selectedCountry
    ? notes.filter((n) => n.country_id === selectedCountry.id).length
    : 0;
  const countryById = new Map(geography.countries.map((c) => [c.id, c]));
  const namesOf = (id: number) => {
    const owner = countryById.get(id);
    return owner ? countrySearchNames(owner) : [];
  };
  const filteredRows = notes.filter(
    (n) =>
      (!country || n.country_id === Number(country)) &&
      (!continent ||
        geography.links.some(
          (link) => link.country_id === n.country_id && link.continent_id === Number(continent),
        )) &&
      matchesNoteFilters(n, { search, denomination, yearFrom, yearTo }, namesOf(n.country_id)),
  );
  const rows = selectedCountry ? sortNotesByPickId(filteredRows) : filteredRows;
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 25)));
  const visibleNotes = pageItems(rows, current);
  const noteRatings = useNoteRatings(visibleNotes.map((n) => n.id));
  const ratingsById = new Map((noteRatings.data ?? []).map((rating) => [rating.note_id, rating] as const));
  const filteredCountries = countriesForContinent(
    geography.countries,
    geography.links,
    continent ? Number(continent) : null,
  );
  const view = initialSearch.view === "table" ? "table" : "grid";
  const marketLabel = t("متوفرة للبيع في سوق قرطاس", "Available for sale in QurtaShop");
  function syncRouteSearch(
    nextCountry: string,
    nextContinent: string,
    nextView: "grid" | "table" = view,
  ) {
    const c = optionalPositiveInteger(nextCountry);
    const cont = optionalPositiveInteger(nextContinent);
    void navigate({
      search: {
        ...(c ? { country: c } : {}),
        ...(cont ? { continent: cont } : {}),
        ...(nextView === "table" ? { view: "table" as const } : {}),
      },
      replace: true,
    });
  }
  return (
    <Shell active="public-qurtapedia" publicView>
      <h1 className="text-3xl font-bold">{t("موسوعة قرطاس", "QurtaPedia")}</h1>
      <div className="mt-7 flex flex-wrap gap-3 border-y py-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute start-3 top-3 size-4 text-muted-foreground" />
          <Input
            className="ps-10"
            aria-label={t("البحث في العملات", "Search banknotes")}
            value={search}
            placeholder={t("البلد أو الاسم أو Q-ID أو Pick…", "Country, name, Q-ID or Pick…")}
            onChange={(e) => {
              const value = e.target.value;
              setSearch(value);
              setPage(1);
              // Typing a country's Arabic or English name selects it and its continent.
              const hit = findCountryBySearch(geography.countries, value);
              if (hit) {
                const nextContinent = continentFor(hit.id, undefined);
                pickedBySearch.current = true;
                setCountry(String(hit.id));
                setContinent(nextContinent);
                syncRouteSearch(String(hit.id), nextContinent);
              } else if (pickedBySearch.current) {
                pickedBySearch.current = false;
                setCountry("");
                setContinent("");
                syncRouteSearch("", "");
              }
            }}
          />
        </div>
        <ContinentSelect
          continents={geography.continents}
          allLabel={t("جميع القارات والتجمعات", "All continents & groups")}
          value={continent}
          onChange={(nextContinent) => {
            pickedBySearch.current = false;
            setContinent(nextContinent);
            setCountry("");
            setPage(1);
            syncRouteSearch("", nextContinent);
          }}
        />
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
            const nextContinent =
              continent || continentFor(next ? Number(next) : undefined, undefined);
            pickedBySearch.current = false;
            setCountry(next);
            setContinent(nextContinent);
            setPage(1);
            syncRouteSearch(next, nextContinent);
          }}
        />
        <Input
          className="w-24"
          inputMode="decimal"
          aria-label={t("البحث بالقيمة", "Search by value")}
          placeholder={t("القيمة", "Value")}
          value={denomination}
          onChange={(e) => {
            setDenomination(e.target.value);
            setPage(1);
          }}
        />
        <div className="flex gap-2">
          <Input
            className="w-24"
            type="number"
            aria-label={t("السنة من", "Year from")}
            placeholder={t("السنة من", "Year from")}
            value={yearFrom}
            onChange={(e) => {
              setYearFrom(e.target.value);
              setPage(1);
            }}
          />
          <Input
            className="w-24"
            type="number"
            aria-label={t("السنة إلى", "Year to")}
            placeholder={t("إلى", "To")}
            value={yearTo}
            onChange={(e) => {
              setYearTo(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div
          className="ms-auto flex gap-1"
          role="group"
          aria-label={t("طريقة العرض", "View mode")}
        >
          <Button
            size="icon"
            variant={view === "grid" ? "default" : "outline"}
            aria-label={t("عرض المربعات", "Grid view")}
            title={t("عرض المربعات", "Grid view")}
            aria-pressed={view === "grid"}
            onClick={() => syncRouteSearch(country, continent, "grid")}
          >
            <LayoutGrid />
          </Button>
          <Button
            size="icon"
            variant={view === "table" ? "default" : "outline"}
            aria-label={t("عرض الجدول", "Table view")}
            title={t("عرض الجدول", "Table view")}
            aria-pressed={view === "table"}
            onClick={() => syncRouteSearch(country, continent, "table")}
          >
            <Rows3 />
          </Button>
        </div>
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
      {view === "table" ? (
        rows.length > 0 && (
          <div className="overflow-x-auto rounded-md border bg-card">
            <Table
              data-testid="qurtapedia-table"
              className="[&_th]:text-center [&_td]:text-center"
            >
              <TableHeader>
                <TableRow>
                  <TableHead className="w-28">{t("الصورة", "Image")}</TableHead>
                  <TableHead>{t("البلد", "Country")}</TableHead>
                  <TableHead>{t("القيمة", "Value")}</TableHead>
                  <TableHead>{t("السنة", "Year")}</TableHead>
                  <TableHead>Pick</TableHead>
                  <TableHead>Q-ID</TableHead>
                  <TableHead className="text-center">{t("السوق", "Market")}</TableHead>
                  {albumUsable && <TableHead>{t("ألبوم عملاتي", "My Album")}</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleNotes.map((n) => {
                  const c = countryById.get(n.country_id);
                  return (
                    <TableRow key={n.id}>
                      <TableCell>
                        <Link
                          to="/qurtapedia/$slug"
                          params={{ slug: n.slug }}
                          className="inline-flex items-center justify-center"
                          aria-label={t(`عرض تفاصيل ${n.q_id}`, `View ${n.q_id} details`)}
                        >
                          {n.front_face ? (
                            <img
                              src={n.front_face}
                              alt=""
                              loading="lazy"
                              className="h-12 w-24 object-contain"
                            />
                          ) : (
                            <Image className="size-8 text-muted-foreground" />
                          )}
                        </Link>
                      </TableCell>
                      <TableCell>{c ? countryName(c, lang) : "—"}</TableCell>
                      <TableCell>
                        {n.denomination} {pick(n.unit_ar, n.unit_en)}
                      </TableCell>
                      <TableCell>{n.year_released}</TableCell>
                      <TableCell>
                        <span dir="ltr" className="inline-block">{n.pick_id || "—"}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-gold">
                        <Link
                          to="/qurtapedia/$slug"
                          params={{ slug: n.slug }}
                          dir="ltr"
                          className="inline-block hover:text-primary"
                        >
                          {n.q_id}
                        </Link>
                      </TableCell>
                      <TableCell className="text-center">
                        {inMarket.has(n.id) ? (
                          <Link
                            to="/souq"
                            search={{ note: n.id }}
                            className="souq-available-badge size-9"
                            aria-label={marketLabel}
                            title={marketLabel}
                          >
                            <ShoppingCart className="size-4" />
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      {albumUsable && (
                        <TableCell>
                          <AlbumToggle noteId={n.id} compact />
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visibleNotes.map((n) => (
            <article key={n.id} className="relative overflow-hidden rounded-md border bg-card">
              {inMarket.has(n.id) && (
                <Link
                  to="/souq"
                  search={{ note: n.id }}
                  className="souq-available-badge absolute end-3 top-3 z-10 size-10"
                  aria-label={marketLabel}
                  title={marketLabel}
                >
                  <ShoppingCart className="size-5" />
                </Link>
              )}
              <CardImages note={n} active={activeImageNote === n.id} onActivate={() => setActiveImageNote(n.id)} />
              <Link to="/qurtapedia/$slug" params={{ slug: n.slug }}
                aria-label={t(`عرض تفاصيل ${n.q_id}`, `View ${n.q_id} details`)}
                className="block after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-gold">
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
              <div className="flex flex-col items-start gap-2 px-4 pb-4">
                <NoteRating
                  noteId={n.id}
                  rating={ratingsById.get(n.id)}
                  deviceId={noteRatings.deviceId}
                  compact
                />
                <AlbumToggle noteId={n.id} />
              </div>
            </article>
          ))}
        </div>
      )}
      {!rows.length && (
        <p className="py-16 text-center text-muted-foreground">
          {selectedCountry && !search.trim() && !denomination.trim() && !yearFrom && !yearTo
            ? t(
                "لم تُنشر عملات ورقية لهذا البلد بعد",
                "No published banknotes for this country yet",
              )
            : t("لا توجد عملات منشورة مطابقة", "No matching published banknotes")}
        </p>
      )}
      <Pagination total={rows.length} page={current} onChange={setPage} />
    </Shell>
  );
}
