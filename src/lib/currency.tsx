import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Lang } from "./i18n";
import { publicCurrencyMarksOptions } from "./geography.queries";

export type DisplayCurrency = "AED" | "SAR";
export const CURRENCY_STORAGE_KEY = "qurtas_currency";

export type CurrencyMarkInfo = { code: string; icon: string | null };

export const DISPLAY_CURRENCIES: Record<
  DisplayCurrency,
  { ar: string; en: string; code: string; unitsPerAed: number }
> = {
  AED: {
    ar: "الدرهم الإماراتي",
    en: "UAE Dirham",
    code: "AED",
    unitsPerAed: 1,
  },
  SAR: {
    ar: "الريال السعودي",
    en: "Saudi Riyal",
    code: "SAR",
    unitsPerAed: 3.6725 / 3.75,
  },
};

export function parseStoredCurrency(raw: string | null | undefined): DisplayCurrency {
  return raw === "SAR" ? "SAR" : "AED";
}

export function convertFromAed(amountAed: number, currency: DisplayCurrency): number {
  return amountAed * DISPLAY_CURRENCIES[currency].unitsPerAed;
}

export function currencyMark(
  marks: Record<string, string | null | undefined>,
  currency: DisplayCurrency,
): CurrencyMarkInfo {
  const code = DISPLAY_CURRENCIES[currency].code;
  const icon = marks[code]?.trim();
  return { code, icon: icon || null };
}

export function formatAmount(amountAed: number, currency: DisplayCurrency, lang: Lang): string {
  const converted = convertFromAed(amountAed, currency);
  return new Intl.NumberFormat(lang === "ar" ? "ar-AE" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(converted);
}

export function formatMoney(amountAed: number, currency: DisplayCurrency, lang: Lang): string {
  return `${formatAmount(amountAed, currency, lang)} ${DISPLAY_CURRENCIES[currency].code}`;
}

interface CurrencyContextValue {
  currency: DisplayCurrency;
  setCurrency: (currency: DisplayCurrency) => void;
  mark: CurrencyMarkInfo;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "AED",
  setCurrency: () => {},
  mark: { code: "AED", icon: null },
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>("AED");
  const { data } = useQuery(publicCurrencyMarksOptions);

  useEffect(() => {
    try {
      setCurrencyState(parseStoredCurrency(window.localStorage.getItem(CURRENCY_STORAGE_KEY)));
    } catch {
      setCurrencyState("AED");
    }
  }, []);

  function setCurrency(next: DisplayCurrency) {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }
  }

  const mark = currencyMark(data ?? {}, currency);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, mark }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
