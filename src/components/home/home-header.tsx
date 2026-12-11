import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, Feather, Menu, Search, UserRound, X } from "lucide-react";
import type { Geography } from "@/lib/geography";
import { visibleCountry } from "@/lib/geography";
import { countriesForContinent } from "@/lib/home";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { CountrySelect } from "@/components/geography/country-select";
import { LanguageToggle } from "@/components/geography/language-toggle";
import { CurrencySelect } from "@/components/storefront/currency-select";

export function QurtasLogo() {
  const { t } = useLang();
  return (
    <Link
      to="/"
      className="group flex shrink-0 items-center gap-3"
      aria-label={t("قرطاس", "Qurtas")}
    >
      <span className="brand-mark transition-transform group-hover:-rotate-6">
        <Feather className="size-7" />
      </span>
      <span>
        <span className="block font-display text-4xl font-bold leading-none text-gold">
          {t("قرطاس", "Qurtas")}
        </span>
        <span className="mt-1 block text-[10px] tracking-[0.18em] text-muted-foreground">
          {t("عالم العملات والمقتنيات", "BANKNOTES & COLLECTIBLES")}
        </span>
      </span>
    </Link>
  );
}

export function HomeHeader({
  geography,
  showSearch = true,
  initialQuery = "",
}: {
  geography: Geography;
  showSearch?: boolean;
  initialQuery?: string;
}) {
  const { t, pick, dir } = useLang();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [continent, setContinent] = useState<number | null>(null);
  const [country, setCountry] = useState<number | null>(null);

  const countries = useMemo(
    () =>
      countriesForContinent(geography.countries.filter(visibleCountry), geography.links, continent),
    [geography, continent],
  );

  function browse() {
    void navigate({
      to: "/qurtapedia",
      search: {
        ...(country ? { country } : {}),
        ...(continent ? { continent } : {}),
      },
    });
  }

  const navLinks = (
    <>
      <Link to="/" className="home-nav-link" onClick={() => setMenuOpen(false)}>
        {t("الرئيسية", "Home")}
      </Link>
      <Link to="/qurtapedia" className="home-nav-link" onClick={() => setMenuOpen(false)}>
        {t("موسوعة قرطاس", "QurtaPedia")}
      </Link>
      <Link to="/souq" className="home-nav-link" onClick={() => setMenuOpen(false)}>
        {t("سوق قرطاس", "Souq Qurtas")}
      </Link>
      <Link
        to="/guide/$slug"
        params={{ slug: "grading" }}
        className="home-nav-link"
        onClick={() => setMenuOpen(false)}
      >
        {t("دليل المقتني", "Collector's Guide")}
      </Link>
      <Link to="/efficiencies" className="home-nav-link" onClick={() => setMenuOpen(false)}>
        {t("دليل الرموز", "Symbols Guide")}
      </Link>
      <Link
        to="/guide/$slug"
        params={{ slug: "faq" }}
        className="home-nav-link"
        onClick={() => setMenuOpen(false)}
      >
        {t("الأسئلة المتكررة", "FAQ")}
      </Link>
    </>
  );

  return (
    <header dir={dir} className="relative z-40">
      <div className="bg-topbar">
        <div className="home-container flex min-h-12 flex-wrap items-center justify-between gap-3 py-2">
          <form
            role="search"
            className="relative w-full min-w-0 sm:w-auto sm:max-w-md sm:flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              const q = query.trim();
              if (q) void navigate({ to: "/search", search: { q } });
            }}
          >
            <input
              type="search"
              name="q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t("البحث في قرطاس", "Search Qurtas")}
              placeholder={t("أخبرني عن ماذا تبحث ؟", "Tell me, what are you looking for?")}
              className="h-9 w-full rounded-full border border-gold/40 bg-card pe-11 ps-4 text-sm outline-hidden transition-shadow placeholder:text-muted-foreground focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-gold/25"
            />
            <button
              type="submit"
              aria-label={t("ابحث", "Search")}
              className="absolute inset-y-1 end-1 grid w-8 place-items-center rounded-full bg-gold text-primary-foreground transition-colors hover:bg-gold/90"
            >
              <Search className="size-4" />
            </button>
          </form>
          <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
            <CurrencySelect compact />
            <LanguageToggle />
            <Button asChild size="sm" className="bg-gold text-primary-foreground hover:bg-gold/90">
              <Link to="/auth">
                <UserRound className="size-4" />
                {t("تسجيل الدخول", "Sign in")}
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost" className="px-2 text-xs">
              <Link to="/auth">{t("تسجيل جديد", "Create account")}</Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="border-b bg-card">
        <div className="home-container flex min-h-24 items-center justify-between gap-5 py-4">
          <QurtasLogo />
          <nav
            className="hidden items-center gap-7 lg:flex"
            aria-label={t("التنقل الرئيسي", "Main navigation")}
          >
            {navLinks}
          </nav>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={menuOpen ? t("إغلاق القائمة", "Close menu") : t("فتح القائمة", "Open menu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X /> : <Menu />}
          </Button>
        </div>
        {menuOpen && (
          <nav
            className="home-container flex flex-col border-t py-3 lg:hidden"
            aria-label={t("تنقل الجوال", "Mobile navigation")}
          >
            {navLinks}
          </nav>
        )}
      </div>

      {showSearch && (
        <div className="border-b bg-card shadow-sm">
          <div className="home-container py-4">
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <label className="home-filter">
                <span className="sr-only">
                  {t("اختر القارة أو التجمع", "Choose continent or group")}
                </span>
                <select
                  aria-label={t("اختر القارة أو التجمع", "Choose continent or group")}
                  value={continent ?? ""}
                  onChange={(event) => {
                    setContinent(event.target.value ? Number(event.target.value) : null);
                    setCountry(null);
                  }}
                >
                  <option value="">{t("كل القارات والتجمعات", "All continents & groups")}</option>
                  {geography.continents.map((item) => (
                    <option key={item.id} value={item.id}>
                      {pick(item.name_ar, item.name_en)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-4 size-4 text-muted-foreground" />
              </label>
              <CountrySelect
                variant="home"
                ariaLabel={t("اختر البلد", "Choose country")}
                allLabel={t("كل البلدان", "All countries")}
                placeholder={t("كل البلدان", "All countries")}
                searchPlaceholder={t("ابحث عن البلد…", "Search country…")}
                emptyLabel={t("لا توجد بلدان مطابقة", "No matching countries")}
                countries={countries}
                value={country ? String(country) : ""}
                onChange={(next) => setCountry(next ? Number(next) : null)}
              />
              <Button
                onClick={browse}
                className="h-12 rounded-md bg-gold px-8 text-primary-foreground hover:bg-gold/90"
              >
                <Search className="size-4" />
                {t("اعرض", "Explore")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
