import { Coins } from "lucide-react";
import { DISPLAY_CURRENCIES, useCurrency, type DisplayCurrency } from "@/lib/currency";
import { useLang } from "@/lib/i18n";

export function CurrencySelect({ compact = false }: { compact?: boolean }) {
  const { currency, setCurrency } = useCurrency();
  const { isAr, t } = useLang();

  return (
    <label
      className="flex h-9 shrink-0 items-center gap-2 rounded-full border bg-card px-3 text-xs shadow-sm"
      title={t("عملة عرض الأسعار", "Price display currency")}
    >
      <Coins className="size-4 text-gold" aria-hidden="true" />
      <span className="sr-only">{t("عملة عرض الأسعار", "Price display currency")}</span>
      <select
        aria-label={t("عملة عرض الأسعار", "Price display currency")}
        value={currency}
        onChange={(event) => setCurrency(event.target.value as DisplayCurrency)}
        className="max-w-36 cursor-pointer bg-transparent font-semibold outline-none"
      >
        {(Object.keys(DISPLAY_CURRENCIES) as DisplayCurrency[]).map((code) => (
          <option key={code} value={code}>
            {compact ? code : isAr ? DISPLAY_CURRENCIES[code].ar : DISPLAY_CURRENCIES[code].en}
          </option>
        ))}
      </select>
    </label>
  );
}
