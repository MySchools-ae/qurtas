import { useLang } from "@/lib/i18n";
import { formatAmount, useCurrency } from "@/lib/currency";
import { CurrencyMark } from "./currency-mark";

/** An AED amount in the visitor's currency, with the currency icon instead of its letters. */
export function Money({ value, className = "" }: { value: number; className?: string }) {
  const { lang } = useLang();
  const { currency } = useCurrency();
  return (
    <span className={`inline-flex items-baseline gap-1 whitespace-nowrap ${className}`}>
      {formatAmount(value, currency, lang)}
      <CurrencyMark />
    </span>
  );
}
