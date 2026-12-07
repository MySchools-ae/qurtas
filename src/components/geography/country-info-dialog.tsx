import { Link } from "@tanstack/react-router";
import { ExternalLink, Volume2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  countryFlagUrl,
  countryName,
  countryWikipediaLink,
  safeExternalUrl,
  type Continent,
  type Country,
  type Geography,
} from "@/lib/geography";
import { formatIsoToDmy } from "@/lib/date";
import { useLang } from "@/lib/i18n";

type CountryInfoDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  country: Country;
  continents: Continent[];
  links: Geography["links"];
  notesCount: number;
  showBanknotesLink?: boolean;
};

export function CountryInfoDialog({
  open,
  onOpenChange,
  country,
  continents,
  links,
  notesCount,
  showBanknotesLink = false,
}: CountryInfoDialogProps) {
  const { lang, t, pick } = useLang();
  const name = countryName(country, lang);
  const politicalName = pick(country.political_name_ar, country.political_name_en);
  const flagUrl = countryFlagUrl(country);
  const linkedContinents = continents
    .filter((cont) =>
      links.some((link) => link.country_id === country.id && link.continent_id === cont.id),
    )
    .map((cont) => pick(cont.name_ar, cont.name_en))
    .filter(Boolean)
    .join(t("، ", ", "));
  const capital = pick(country.capital_ar, country.capital_en);
  const nationalDay = formatIsoToDmy(country.national_day);
  const currencyName = pick(country.currency_name_ar, country.currency_name_en);
  const currencyBreaks = pick(country.currency_breaks_ar, country.currency_breaks_en);
  const wikipedia = countryWikipediaLink(country, lang);
  const governmentUrl = safeExternalUrl(
    country.government_website_url || country.official_government_website_url,
  );
  const banknoteUrl = safeExternalUrl(
    country.banknote_website_url || country.Banknote_website_url,
  );
  const facts = [
    { label: t("العاصمة", "Capital"), value: capital },
    { label: t("اليوم الوطني", "National Day"), value: nationalDay, ltr: true },
    { label: t("القارات والتجمعات", "Continents & Groups"), value: linkedContinents },
    { label: t("العملة", "Currency"), value: currencyName },
    { label: t("فئات / أجزاء العملة", "Currency Subunits"), value: currencyBreaks },
    {
      label: t("العملات المنشورة في الموسوعة", "Published Banknotes"),
      value: String(notesCount),
    },
  ].filter((item) => item.value);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] w-[95vw] max-w-3xl overflow-y-auto">
        <DialogHeader className="border-b pb-4">
          <div className="flex flex-wrap items-center gap-4 pe-6">
            {country.emblem && (
              <img
                src={country.emblem}
                alt={t(`شعار ${name}`, `${name} emblem`)}
                className="size-16 shrink-0 object-contain"
              />
            )}
            {flagUrl && (
              <img
                src={flagUrl}
                alt={t(`علم ${name}`, `${name} flag`)}
                className="h-14 w-auto max-w-[120px] shrink-0 object-contain"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <DialogTitle className="text-2xl font-bold leading-snug">{name}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2 text-sm">
                {politicalName && <span>{politicalName}</span>}
                <span dir="ltr" className="font-semibold text-gold">
                  {country.code}
                </span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <dl className="grid gap-4 rounded-md border bg-muted/35 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-xs text-muted-foreground">{fact.label}</dt>
              <dd className="mt-1 text-sm font-medium">
                {fact.ltr ? (
                  <span dir="ltr" className="inline-block">
                    {fact.value}
                  </span>
                ) : (
                  fact.value
                )}
              </dd>
            </div>
          ))}
          {(country.currency_icon || country.currency_code) && (
            <div>
              <dt className="text-xs text-muted-foreground">
                {t("رمز العملة", "Currency Symbol")}
              </dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium">
                {country.currency_icon && (
                  <img
                    src={country.currency_icon}
                    alt={country.currency_code || name}
                    className="h-5 w-auto object-contain"
                  />
                )}
                {country.currency_code && <span dir="ltr">{country.currency_code}</span>}
              </dd>
            </div>
          )}
        </dl>

        {country.national_anthem_audio && (
          <section className="rounded-md border p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Volume2 className="size-4 text-gold" />
              {t("النشيد الوطني", "National Anthem")}
            </h3>
            <audio
              controls
              preload="none"
              src={country.national_anthem_audio}
              className="mt-3 w-full"
            />
          </section>
        )}

        {wikipedia && (
          <a
            href={wikipedia.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-base font-semibold text-link underline underline-offset-4 hover:opacity-80"
          >
            {wikipedia.label}
            <ExternalLink className="size-4" />
          </a>
        )}

        {country.map_image && (
          <section className="space-y-2">
            <h3 className="text-base font-bold">{t("الخريطة", "Map")}</h3>
            <div className="overflow-hidden rounded-md border bg-muted/35 p-3">
              <img
                src={country.map_image}
                alt={t(`خريطة ${name}`, `${name} map`)}
                className="mx-auto max-h-72 w-full object-contain"
              />
            </div>
          </section>
        )}

        {(governmentUrl || banknoteUrl || showBanknotesLink) && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div className="flex flex-wrap gap-2">
              {governmentUrl && (
                <Button asChild size="sm" variant="outline">
                  <a href={governmentUrl} target="_blank" rel="noreferrer">
                    {t("الموقع الحكومي", "Government Website")}
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
              {banknoteUrl && (
                <Button asChild size="sm" variant="outline">
                  <a href={banknoteUrl} target="_blank" rel="noreferrer">
                    {t("موقع العملات الورقية", "Banknotes Website")}
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
            </div>
            {showBanknotesLink && (
              <Button asChild size="sm">
                <Link
                  to="/qurtapedia"
                  search={{ country: country.id }}
                  onClick={() => onOpenChange(false)}
                >
                  {t(
                    `عرض جميع عملات ${name} في الموسوعة`,
                    `View all ${name} banknotes in the encyclopedia`,
                  )}
                </Link>
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}