import { CountrySelect } from "@/components/geography/country-select";
import { type Country } from "@/lib/geography";
import { useLang } from "@/lib/i18n";

export function CountryPicker({
  countries,
  value,
  onChange,
}: {
  countries: Country[];
  value: string;
  onChange: (country: Country) => void;
}) {
  const { t } = useLang();
  return (
    <CountrySelect
      id="note-country"
      countries={countries}
      value={value}
      onChange={(_, country) => {
        if (country) onChange(country);
      }}
      ariaLabel={t("البلد", "Country")}
      placeholder={t("اختر البلد", "Select country")}
      searchPlaceholder={t("ابحث عن البلد…", "Search country…")}
      emptyLabel={t("لا توجد بلدان مطابقة", "No matching countries")}
    />
  );
}
