import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BookOpen, Search, SearchX, Store } from "lucide-react";
import { useMemo } from "react";
import { HomeHeader } from "@/components/home/home-header";
import { HomeFooter } from "@/components/home/home-footer";
import { CurrencyMark } from "@/components/storefront/currency-mark";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { publicSouqOptions } from "@/lib/souq.queries";
import { countryName } from "@/lib/geography";
import { canPurchase, salePrice } from "@/lib/souq";
import { findSearchMatch, highlightParts, type SearchMatch } from "@/lib/site-search";
import { formatAmount, useCurrency } from "@/lib/currency";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Section = "qurtapedia" | "souq";

export const Route = createFileRoute("/search")({
  validateSearch: (search): { q?: string; section?: Section } => {
    const raw = search["q"];
    const q = typeof raw === "string" || typeof raw === "number" ? String(raw).trim().slice(0, 100) : "";
    const section = search["section"];
    return {
      ...(q ? { q } : {}),
      ...(section === "qurtapedia" || section === "souq" ? { section } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "الفهرس الشامل | قرطاس" },
      {
        name: "description",
        content: "ابحث بكلمة مفتاحية واعرف مكانها في موسوعة قرطاس وسوق قرطاس، ثم انتقل إليها مباشرة.",
      },
      { property: "og:title", content: "الفهرس الشامل | قرطاس" },
      {
        property: "og:description",
        content: "فهرس يبيّن أين وردت كلمتك في موسوعة قرطاس وسوق قرطاس.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(publicNotesOptions),
      context.queryClient.ensureQueryData(publicSouqOptions),
      context.queryClient.ensureQueryData(publicGeographyOptions),
    ]);
  },
  component: SearchPage,
});

type Hit = {
  key: string;
  section: Section;
  noteId: number;
  slug: string;
  image: string;
  title: string;
  code: string;
  country: string;
  match: SearchMatch;
  price: number | null;
  listPrice: number | null;
  status: "documented" | "available" | "sold" | "sample" | "unavailable";
};

function SearchPage() {
  const { q = "", section } = Route.useSearch();
  const { data: notes } = useSuspenseQuery(publicNotesOptions);
  const { data: market } = useSuspenseQuery(publicSouqOptions);
  const { data: geography } = useSuspenseQuery(publicGeographyOptions);
  const { t, pick, dir, lang, isAr } = useLang();
  const { currency } = useCurrency();
  const navigate = useNavigate();
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  const hits = useMemo(() => {
    const found: Hit[] = [];
    if (!q) return found;
    const describe = (note: (typeof notes)[number]) => {
      const country = geography.countries.find((c) => c.id === note.country_id);
      const title =
        pick(note.name_ar, note.name_en) ||
        `${note.denomination} ${pick(note.unit_ar, note.unit_en) ?? ""}`.trim();
      return {
        title,
        country: country ? countryName(country, lang) : "",
        details: [
          note.name_ar,
          note.name_en,
          note.q_id,
          country?.name_ar,
          country?.name_en,
          country?.search_sort_name_ar,
          country?.search_sort_name_en,
        ],
      };
    };
    for (const note of notes) {
      const info = describe(note);
      const match = findSearchMatch(q, note.tags, info.details);
      if (match)
        found.push({
          key: `q-${note.id}`,
          section: "qurtapedia",
          noteId: note.id,
          slug: note.slug,
          image: note.front_face ?? "",
          title: info.title,
          code: note.q_id,
          country: info.country,
          match,
          price: null,
          listPrice: null,
          status: "documented",
        });
    }
    for (const item of market.items) {
      const note = notes.find((n) => n.id === item.qurtapedia_id);
      if (!note) continue;
      const info = describe(note);
      const headline = market.headlines.find((h) => h.id === item.headline_id);
      const match = findSearchMatch(q, item.description_ar, [
        ...info.details,
        headline?.name_ar,
        headline?.name_en,
        item.order_code,
      ]);
      if (match)
        found.push({
          key: `s-${item.id}`,
          section: "souq",
          noteId: note.id,
          slug: note.slug,
          image: note.front_face ?? "",
          title: info.title,
          code: item.order_code,
          country: info.country,
          match,
          price: salePrice(item),
          listPrice: Number(item.unit_price),
          status: item.is_demo
            ? "sample"
            : item.sold
              ? "sold"
              : canPurchase(item)
                ? "available"
                : "unavailable",
        });
    }
    return found.sort(
      (a, b) => Number(b.match.source === "keyword") - Number(a.match.source === "keyword"),
    );
  }, [q, notes, market, geography, pick, lang]);

  const count = (s: Section) => hits.filter((h) => h.section === s).length;
  const visible = section ? hits.filter((h) => h.section === section) : hits;
  const tabs: { value: Section | undefined; label: string; total: number }[] = [
    { value: undefined, label: t("الكل", "All"), total: hits.length },
    { value: "qurtapedia", label: t("موسوعة قرطاس", "QurtaPedia"), total: count("qurtapedia") },
    { value: "souq", label: t("سوق قرطاس", "Souq Qurtas"), total: count("souq") },
  ];
  const sectionBadge = (s: Section) => (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold",
        s === "souq"
          ? "border-gold/40 bg-gold/10 text-condition-gold"
          : "border-condition-technical/30 bg-condition-technical/10 text-condition-technical",
      )}
    >
      {s === "souq" ? <Store className="size-3.5" /> : <BookOpen className="size-3.5" />}
      {s === "souq" ? t("سوق قرطاس", "Souq Qurtas") : t("موسوعة قرطاس", "QurtaPedia")}
    </span>
  );
  const statusCell = (hit: Hit) => {
    if (hit.status === "documented")
      return <span className="text-muted-foreground">{t("موثقة في الموسوعة", "Documented")}</span>;
    if (hit.status === "sold")
      return <span className="font-semibold text-destructive">{t("تم البيع", "Sold")}</span>;
    if (hit.status === "sample")
      return <span className="text-muted-foreground">{t("نموذج عرض", "Display sample")}</span>;
    if (hit.status === "unavailable")
      return <span className="text-muted-foreground">{t("غير متاحة حالياً", "Unavailable")}</span>;
    return (
      <span className="font-semibold text-primary">
        {t("متاحة للشراء", "Available")}
        <span className="mt-0.5 block whitespace-nowrap text-foreground">
          {formatAmount(hit.price ?? 0, currency, lang)} <CurrencyMark />
        </span>
      </span>
    );
  };

  return (
    <div dir={dir} className="min-h-screen bg-background">
      <HomeHeader geography={geography} showSearch={false} />
      <main>
        <section className="border-b bg-paper-surface">
          <div className="home-container py-8 md:py-10">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary">
              <Search className="size-4" />
              {t("الفهرس الشامل", "SITE INDEX")}
            </p>
            <h1 className="text-2xl font-extrabold leading-tight md:text-3xl">
              {q ? (
                <>
                  {t("أين وردت", "Where")} <span className="text-gold">«{q}»</span>{" "}
                  {t("في قرطاس؟", "appears in Qurtas")}
                </>
              ) : (
                t("أخبرني عن ماذا تبحث ؟", "Tell me, what are you looking for?")
              )}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground" data-testid="search-summary">
              {q
                ? t(
                    `${hits.length} نتيجة: ${count("qurtapedia")} في موسوعة قرطاس و${count("souq")} في سوق قرطاس`,
                    `${hits.length} results: ${count("qurtapedia")} in QurtaPedia and ${count("souq")} in Souq Qurtas`,
                  )
                : t(
                    "اكتب كلمة مثل: صقر، قلعة، درهم، ثم اعرض مواضعها في الموسوعة والسوق.",
                    "Type a word such as falcon, fort or dirham, then see where it appears.",
                  )}
            </p>
            <form
              role="search"
              className="relative mt-6 max-w-xl"
              onSubmit={(event) => {
                event.preventDefault();
                const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
                void navigate({ to: "/search", search: value ? { q: value } : {} });
              }}
            >
              <input
                key={q}
                type="search"
                name="q"
                defaultValue={q}
                aria-label={t("البحث في قرطاس", "Search Qurtas")}
                placeholder={t("أخبرني عن ماذا تبحث ؟", "Tell me, what are you looking for?")}
                className="h-11 w-full rounded-full border border-gold/40 bg-card pe-12 ps-4 text-sm outline-hidden transition-shadow placeholder:text-muted-foreground focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-gold/25"
              />
              <button
                type="submit"
                aria-label={t("ابحث", "Search")}
                className="absolute inset-y-1 end-1 grid w-9 place-items-center rounded-full bg-gold text-primary-foreground transition-colors hover:bg-gold/90"
              >
                <Search className="size-4" />
              </button>
            </form>
          </div>
        </section>
        {q && (
          <div className="home-container py-8">
            <nav
              className="mb-5 flex flex-wrap gap-2"
              aria-label={t("تصفية حسب القسم", "Filter by section")}
            >
              {tabs.map((tab) => (
                <Link
                  key={tab.value ?? "all"}
                  to="/search"
                  search={{ q, ...(tab.value ? { section: tab.value } : {}) }}
                  aria-current={section === tab.value ? "page" : undefined}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition-colors",
                    section === tab.value
                      ? "border-gold bg-gold text-primary-foreground"
                      : "bg-card hover:bg-muted",
                  )}
                >
                  {tab.label} <span className="opacity-80">({tab.total})</span>
                </Link>
              ))}
            </nav>
            {visible.length === 0 ? (
              <div className="rounded-xl border bg-card px-6 py-14 text-center">
                <SearchX className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-4 font-semibold">
                  {t("لا توجد نتائج مطابقة", "No matching results")}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t(
                    "جرّب كلمة أخرى أو كلمة أقصر، بالعربية أو الإنجليزية.",
                    "Try another or shorter word, in Arabic or English.",
                  )}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
                  <Link to="/qurtapedia" className="text-link underline">
                    {t("تصفح موسوعة قرطاس", "Browse QurtaPedia")}
                  </Link>
                  <Link to="/souq" className="text-link underline">
                    {t("تصفح سوق قرطاس", "Browse Souq Qurtas")}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border bg-card">
                <table className="data-table w-full text-sm" data-testid="search-index">
                  <thead>
                    <tr>
                      {[
                        t("القسم", "Section"),
                        t("العنصر", "Item"),
                        t("موضع الكلمة", "Where it appears"),
                        t("الحالة", "Status"),
                        t("انتقال", "Go"),
                      ].map((heading) => (
                        <th key={heading} className="text-start">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((hit) => (
                      <tr key={hit.key}>
                        <td>{sectionBadge(hit.section)}</td>
                        <td>
                          <div className="flex min-w-56 items-center gap-3">
                            {hit.image ? (
                              <img
                                src={hit.image}
                                alt=""
                                loading="lazy"
                                className="h-12 w-20 shrink-0 object-contain"
                              />
                            ) : (
                              <span className="h-12 w-20 shrink-0 rounded bg-muted" />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold">{hit.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {hit.country && <span>{hit.country} · </span>}
                                <span dir="ltr">{hit.code}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <p>
                            {highlightParts(hit.match.text, q).map((part, index) =>
                              part.hit ? (
                                <mark
                                  key={index}
                                  className="rounded bg-gold/25 px-0.5 font-bold text-foreground"
                                >
                                  {part.text}
                                </mark>
                              ) : (
                                <span key={index}>{part.text}</span>
                              ),
                            )}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {hit.match.source === "keyword"
                              ? t("كلمة مفتاحية", "Search keyword")
                              : t("من بيانات العملة", "From the banknote details")}
                          </p>
                        </td>
                        <td>{statusCell(hit)}</td>
                        <td>
                          {hit.section === "souq" ? (
                            <Link
                              to="/souq"
                              search={{ note: hit.noteId }}
                              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-gold px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-gold/90"
                            >
                              {t("افتح في السوق", "Open in Souq")}
                              <Arrow className="size-4" />
                            </Link>
                          ) : (
                            <Link
                              to="/qurtapedia/$slug"
                              params={{ slug: hit.slug }}
                              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-gold/50 px-3 py-2 text-xs font-semibold hover:bg-gold/10"
                            >
                              {t("افتح في الموسوعة", "Open in QurtaPedia")}
                              <Arrow className="size-4" />
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
      <HomeFooter />
    </div>
  );
}
