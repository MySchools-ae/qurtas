import { useLang } from "@/lib/i18n";
import { formatAmount, useCurrency } from "@/lib/currency";
import { CurrencyMark } from "./currency-mark";

/** An AED amount in the visitor's currency, with the currency icon instead of its letters; negative amounts show in red. */
export function Money({ value, className = "" }: { value: number; className?: string }) {
  const { lang } = useLang();
  const { currency } = useCurrency();
  return (
    <span dir={value < 0 ? "ltr" : undefined} className={`inline-flex items-baseline gap-1 whitespace-nowrap ${value < 0 ? "text-destructive" : ""} ${className}`}>
      {value < 0 && <CurrencyMark />}
      <bdi dir="ltr">{formatAmount(value, currency, lang)}</bdi>
      {value >= 0 && <CurrencyMark />}
    </span>
  );
}
