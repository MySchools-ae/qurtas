import { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  countryFlagUrl,
  countryName,
  type Continent,
  type Country,
  type Geography,
} from "@/lib/geography";
import { useLang } from "@/lib/i18n";
import { CountryInfoDialog } from "./country-info-dialog";

export function CountryIdentityBadges({
  country,
  continents,
  links,
  notesCount,
  showBanknotesLink = false,
  flagHeight = 80,
}: {
  country: Country;
  continents: Continent[];
  links: Geography["links"];
  notesCount: number;
  showBanknotesLink?: boolean;
  flagHeight?: 60 | 80;
}) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const name = countryName(country, lang);
  const flagUrl = countryFlagUrl(country);
  const tip = t("معلومات البلد", "Country Info");
  const label = t(`عرض معلومات ${name}`, `Show ${name} information`);

  return (
    <>
      <div className="flex shrink-0 items-center gap-3">
        {country.emblem && (
          <button
            type="button"
            className="country-identity-btn"
            title={tip}
            aria-label={`${label} — ${t("الشعار الرسمي", "Official Emblem")}`}
            onClick={() => setOpen(true)}
          >
            <img
              src={country.emblem}
              alt={t(`الشعار الرسمي لـ ${name}`, `${name} official emblem`)}
              className={flagHeight === 60 ? "size-20 object-contain" : "size-16 object-contain sm:size-20"}
            />
            <span className="country-identity-tip" aria-hidden="true">
              {tip}
            </span>
          </button>
        )}
        {flagUrl && (
          <button
            type="button"
            className="country-identity-btn"
            title={tip}
            aria-label={`${label} — ${t("العلم", "Flag")}`}
            onClick={() => setOpen(true)}
          >
            <img
              src={flagUrl}
              alt={t(`علم ${name}`, `${name} flag`)}
              className={flagHeight === 60 ? "h-[60px] w-auto max-w-[140px] object-contain" : "h-16 w-auto max-w-[140px] object-contain sm:h-20"}
            />
            <span className="country-identity-tip" aria-hidden="true">
              {tip}
            </span>
          </button>
        )}
        {!country.emblem && !flagUrl && (
          <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
            <Info className="size-4" />
            {tip}
          </Button>
        )}
      </div>
      <CountryInfoDialog
        open={open}
        onOpenChange={setOpen}
        country={country}
        continents={continents}
        links={links}
        notesCount={notesCount}
        showBanknotesLink={showBanknotesLink}
      />
    </>
  );
}