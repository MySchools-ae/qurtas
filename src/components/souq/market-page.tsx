import { useEffect, useState } from "react";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, useSearch } from "@tanstack/react-router";
import { SlidersHorizontal, Search, ShoppingCart, RotateCcw, Store, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { HomeHeader } from "@/components/home/home-header";
import { HomeFooter } from "@/components/home/home-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CountrySelect } from "@/components/geography/country-select";
import { Pagination } from "@/components/geography/pagination";
import { publicSouqOptions } from "@/lib/souq.queries";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { useLang } from "@/lib/i18n";
import { DISPLAY_CURRENCIES, useCurrency } from "@/lib/currency";
import { emptyFilters, matchesSouq, addCartEntry, cartQuantity } from "@/lib/souq";
import { readStoredCart, recordSouqVisit, writeStoredCart } from "@/lib/souq-cart";
import { noteDisplayName } from "@/lib/home";
import { countriesForContinent } from "@/lib/home";
import { pageItems } from "@/lib/geography";
import { supabase } from "@/integrations/supabase/client";
import { getSouqAccess } from "@/lib/souq.functions";
import { MarketCard } from "./market-card";
import { MarketCart, type CartEntry } from "./cart";
import { ConditionGuideDialog } from "./condition-guide";
export function MarketPage() {
  const { data: market } = useSuspenseQuery(publicSouqOptions),
    { data: notes } = useSuspenseQuery(publicNotesOptions),
    { data: geography } = useSuspenseQuery(publicGeographyOptions);
  const { t, pick, dir } = useLang();
  const { currency } = useCurrency();
  const { note: noteFilter } = useSearch({ from: "/souq" });
  const focusedNote = noteFilter ? notes.find((n) => n.id === noteFilter) : undefined;
  const [draft, setDraft] = useState({ ...emptyFilters }),
    [filters, setFilters] = useState({ ...emptyFilters }),
    [expanded, setExpanded] = useState(false),
    [page, setPage] = useState(1),
    [cartOpen, setCartOpen] = useState(false),
    [guideOpen, setGuideOpen] = useState(false),
    [entries, setEntries] = useState<CartEntry[]>([]),
    [hydrated, setHydrated] = useState(false);
  const accessFn = useServerFn(getSouqAccess);
  const { data: access } = useQuery({
    queryKey: ["souq", "access"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return { admin: false, views: [] };
      return accessFn();
    },
    retry: false,
  });
  useEffect(() => {
    setEntries(readStoredCart());
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated) writeStoredCart(entries);
  }, [entries, hydrated]);
  const rows = market.items
    .flatMap((item) => {
      const note = notes.find((n) => n.id === item.qurtapedia_id);
      return note &&
        (!noteFilter || note.id === noteFilter) &&
        matchesSouq(item, note, filters, geography.links, DISPLAY_CURRENCIES[currency].unitsPerAed)
        ? [{ item, note }]
        : [];
    })
    .sort(
      (a, b) =>
        a.note.pick_id.localeCompare(b.note.pick_id, "en", { numeric: true }) ||
        a.item.id - b.item.id,
    );
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 25)));
  const active = Object.values(filters).filter(Boolean).length;
  function change(key: keyof typeof draft, value: string) {
    setDraft((v) => ({ ...v, [key]: value, ...(key === "continent" ? { country: "" } : {}) }));
  }
  function search() {
    if (
      (draft.yearFrom && draft.yearTo && Number(draft.yearFrom) > Number(draft.yearTo)) ||
      (draft.priceFrom && draft.priceTo && Number(draft.priceFrom) > Number(draft.priceTo))
    ) {
      toast.error(t("قيمة «من» يجب ألا تتجاوز «إلى»", "From must not exceed To"));
      return;
    }
    setFilters({ ...draft });
    setPage(1);
  }
  function add(id: number) {
    const item = market.items.find((i) => i.id === id);
    if (!item) return;
    setEntries((v) => addCartEntry(v, item));
    setCartOpen(true);
  }
  const visit = recordSouqVisit;
  const select = (
    key: "headline" | "grade" | "condition",
    label: string,
    options: { id: number; name_ar: string; name_en: string }[],
  ) => (
    <label className="min-w-0 space-y-2">
      <span className="block text-xs text-muted-foreground">{label}</span>
      <select
        className="filter-control w-full"
        aria-label={label}
        value={draft[key]}
        onChange={(e) => change(key, e.target.value)}
      >
        <option value="">{t("الكل", "All")}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {pick(o.name_ar, o.name_en)}
          </option>
        ))}
      </select>
    </label>
  );
  const numeric = (key: "yearFrom" | "yearTo" | "priceFrom" | "priceTo", label: string) => (
    <label className="min-w-0 space-y-2">
      <span className="block text-xs text-muted-foreground">{label}</span>
      <Input
        type="number"
        min="0"
        aria-label={label}
        value={draft[key]}
        onChange={(e) => change(key, e.target.value)}
      />
    </label>
  );
  return (
    <div dir={dir} className="min-h-screen bg-background">
      <HomeHeader geography={geography} showSearch={false} />
      <main className="home-container py-8 md:py-10">
        <div className="mb-7 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-gold">
              <Store className="size-4" />
              <span className="text-xs font-semibold">
                {t("عملات ومقتنيات", "BANKNOTES & COLLECTIBLES")}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold md:text-4xl">{t("سوق قرطاس", "Souq Qurtas")}</h1>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setGuideOpen(true)}>
              <BookOpen />
              {t("دليل المواصفات والرموز", "Specifications & symbols guide")}
            </Button>
            {access?.admin && (
              <Button asChild variant="outline">
                <Link to="/souq-admin">{t("إدارة السوق", "Manage market")}</Link>
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => setCartOpen(true)}
              aria-label={t("فتح العربة", "Open cart")}
            >
              <ShoppingCart />
              <span>
                {entries.reduce((s, e) => {
                  const i = market.items.find((i) => i.id === e.id);
                  return s + (i ? cartQuantity(i, e.quantity) : 0);
                }, 0)}
              </span>
            </Button>
          </div>
        </div>
        <div className="border-y py-4">
          <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto_auto]">
            <select
              className="filter-control min-w-0"
              aria-label={t("تصفية القارة", "Filter continent")}
              value={draft.continent}
              onChange={(e) => change("continent", e.target.value)}
            >
              <option value="">{t("كل القارات والتجمعات", "All continents & groups")}</option>
              {geography.continents.map((c) => (
                <option value={c.id} key={c.id}>
                  {pick(c.name_ar, c.name_en)}
                </option>
              ))}
            </select>
            <CountrySelect
              countries={countriesForContinent(
                geography.countries,
                geography.links,
                draft.continent ? Number(draft.continent) : null,
              )}
              variant="filter"
              value={draft.country}
              onChange={(v) => change("country", v)}
              ariaLabel={t("تصفية البلد", "Filter country")}
              allLabel={t("كل البلدان", "All countries")}
              placeholder={t("كل البلدان", "All countries")}
              searchPlaceholder={t("ابحث عن البلد…", "Search country…")}
              emptyLabel={t("لا توجد بلدان مطابقة", "No matching countries")}
            />
            <Button className="bg-gold text-primary-foreground hover:bg-gold/90" onClick={search}>
              <Search />
              {t("اعرض", "Explore")}
            </Button>
            <Button
              size="icon"
              variant={expanded ? "secondary" : "outline"}
              title={t("التصفية المتقدمة", "Advanced filters")}
              aria-label={t("التصفية المتقدمة", "Advanced filters")}
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
            >
              <SlidersHorizontal />
            </Button>
          </div>
          {expanded && (
            <form
              className="mt-5 grid gap-4 border-t pt-5 sm:grid-cols-2 lg:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                search();
              }}
            >
              {select("headline", t("حسب العنوان", "Headline"), market.headlines)}
              <label className="space-y-2">
                <span className="block text-xs text-muted-foreground">
                  {t("قيمة العملة", "Denomination")}
                </span>
                <Input
                  aria-label={t("قيمة العملة", "Denomination")}
                  value={draft.denomination}
                  onChange={(e) => change("denomination", e.target.value)}
                />
              </label>
              {select("grade", t("درجة الكفاءة", "Grade"), market.grades)}
              {select("condition", t("حالة العملة", "Condition"), market.conditions)}
              {numeric("yearFrom", t("سنة الإصدار من", "Issue year from"))}
              {numeric("yearTo", t("سنة الإصدار إلى", "Issue year to"))}
              {numeric("priceFrom", t("السعر من", "Price from") + ` (${currency})`)}
              {numeric("priceTo", t("السعر إلى", "Price to") + ` (${currency})`)}
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit">
                  <Search />
                  {t("بحث", "Search")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setDraft({ ...emptyFilters });
                    setFilters({ ...emptyFilters });
                    setPage(1);
                  }}
                >
                  <RotateCcw />
                  {t("مسح", "Reset")}
                </Button>
              </div>
            </form>
          )}
        </div>
        <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs text-muted-foreground">
          <span>
            {t("الترتيب حسب مرجع Pick", "Sorted by Pick reference")}
            {active ? ` · ${active} ${t("مرشحات نشطة", "active filters")}` : ""}
          </span>
          {market.items.some((i) => i.is_demo) && (
            <span>
              {t(
                "نموذج العرض تجريبي وغير متاح للشراء",
                "Display sample is illustrative and not for sale",
              )}
            </span>
          )}
        </div>
        {focusedNote && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card px-4 py-3 text-sm"
            data-testid="souq-note-filter"
          >
            <span>
              {t("قطع السوق لعملة:", "Market items for:")}{" "}
              <strong>{noteDisplayName(focusedNote, pick)}</strong>{" "}
              <span dir="ltr" className="text-gold">
                {focusedNote.q_id}
              </span>
            </span>
            <Button asChild variant="outline" size="sm">
              <Link to="/souq">{t("عرض كل القطع", "Show all items")}</Link>
            </Button>
          </div>
        )}
        <Pagination total={rows.length} page={current} onChange={setPage} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {pageItems(rows, current).map(({ item, note }) => (
            <MarketCard
              key={item.id}
              item={item}
              note={note}
              country={geography.countries.find((c) => c.id === note.country_id)}
              headlines={market.headlines}
              grades={market.grades}
              conditions={market.conditions}
              admin={access?.admin ?? false}
              {...(access?.admin
                ? { views: access.views.find((v) => v.item_id === item.id)?.views_count ?? 0 }
                : {})}
              onAdd={() => add(item.id)}
              onVisit={() => visit(item.id)}
            />
          ))}
        </div>
        {!rows.length && (
          <div className="py-20 text-center">
            <Store className="mx-auto mb-4 size-10 text-gold" />
            <p>{t("لا توجد قطع مطابقة", "No matching items")}</p>
            <Button
              variant="ghost"
              className="mt-3"
              onClick={() => {
                setDraft({ ...emptyFilters });
                setFilters({ ...emptyFilters });
              }}
            >
              {t("عرض جميع القطع", "Show all items")}
            </Button>
          </div>
        )}
        <Pagination total={rows.length} page={current} onChange={setPage} />
      </main>
      <HomeFooter />
      <ConditionGuideDialog
        conditions={market.conditions}
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
      />
      <MarketCart
        admin={access?.admin ?? false}
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        entries={entries}
        items={market.items}
        onChange={setEntries}
      />
    </div>
  );
}
