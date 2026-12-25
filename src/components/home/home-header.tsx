import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import type { Geography } from "@/lib/geography";
import { visibleCountry } from "@/lib/geography";
import { countriesForContinent } from "@/lib/home";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { CountrySelect } from "@/components/geography/country-select";
import { ContinentSelect } from "@/components/geography/continent-select";
import { PublicNavigation } from "@/components/geography/public-navigation";
import { SiteLogo } from "@/components/site-logo";

export function QurtasLogo() {
  const { t } = useLang();
  return (
    <Link
      to="/"
      className="group flex min-w-0 items-center"
      aria-label={t("قرطاس", "Qurtas")}
    >
      <SiteLogo className="h-16 transition-transform group-hover:scale-[1.03]" />
    </Link>
  );
}

export function HomeHeader({
  geography,
  showSearch = true,
}: {
  geography: Geography;
  showSearch?: boolean;
}) {
  const { t, dir } = useLang();
  const navigate = useNavigate();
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

  return (
    <>
      <PublicNavigation />
      {showSearch && (
        <section
          dir={dir}
          className="border-b bg-card shadow-sm"
          aria-label={t("استكشاف الموسوعة", "Explore the encyclopedia")}
        >
          <div className="home-container py-4">
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <ContinentSelect
                continents={geography.continents}
                value={continent ? String(continent) : ""}
                allLabel={t("كل القارات والتجمعات", "All continents & groups")}
                className="min-h-12"
                onChange={(next) => {
                  setContinent(next ? Number(next) : null);
                  setCountry(null);
                }}
              />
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
        </section>
      )}
    </>
  );
}
