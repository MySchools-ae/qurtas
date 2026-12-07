import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { StaticPage } from "@/lib/static-pages";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/geography/language-toggle";
import { CurrencySelect } from "@/components/storefront/currency-select";
import { QurtasLogo } from "./home-header";

export function StaticInfoPage({ page }: { page: StaticPage }) {
  const { t, dir, isAr } = useLang();
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  return (
    <div dir={dir} className="info-page">
      <header className="border-b bg-card">
        <div className="home-container flex min-h-20 flex-wrap items-center justify-between gap-3 py-3">
          <QurtasLogo />
          <div className="flex items-center gap-2">
            <CurrencySelect compact />
            <LanguageToggle />
            <Button asChild variant="outline" size="sm">
              <Link to="/">{t("الرئيسية", "Home")}</Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="home-container py-10 md:py-14">
        <article className="info-paper mx-auto max-w-4xl">
          <span className="home-kicker">
            {t("قرطاس · دليل الاستخدام", "Qurtas · Help & guidance")}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">
            {t(page.titleAr, page.titleEn)}
          </h1>
          <p className="mt-4 border-b pb-6">{t(page.descriptionAr, page.descriptionEn)}</p>
          {page.sections.map((section) => (
            <section key={section.titleEn}>
              <h2>{t(section.titleAr, section.titleEn)}</h2>
              <p>{t(section.bodyAr, section.bodyEn)}</p>
            </section>
          ))}
          <div className="mt-10 flex flex-wrap gap-3 border-t pt-6">
            <Button asChild className="bg-gold text-primary-foreground hover:bg-gold/90">
              <Link to="/qurtapedia">{t("استكشف الموسوعة", "Explore the encyclopedia")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/">
                <BackArrow className="size-4" />
                {t("العودة للرئيسية", "Back home")}
              </Link>
            </Button>
          </div>
        </article>
      </main>
    </div>
  );
}
