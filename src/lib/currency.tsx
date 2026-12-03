import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "./i18n";

export type DisplayCurrency = "AED" | "SAR";
export const CURRENCY_STORAGE_KEY = "qurtas_currency";

export const DISPLAY_CURRENCIES: Record<
  DisplayCurrency,
  { ar: string; en: string; symbolAr: string; symbolEn: string; unitsPerAed: number }
> = {
  AED: {
    ar: "الدرهم الإماراتي",
    en: "UAE Dirham",
    symbolAr: "د.إ",
    symbolEn: "AED",
    unitsPerAed: 1,
  },
  SAR: {
    ar: "الريال السعودي",
    en: "Saudi Riyal",
    symbolAr: "ر.س",
    symbolEn: "SAR",
    unitsPerAed: 3.6725 / 3.75,
  },
};

export function parseStoredCurrency(raw: string | null | undefined): DisplayCurrency {
  return raw === "SAR" ? "SAR" : "AED";
}

export function convertFromAed(amountAed: number, currency: DisplayCurrency): number {
  return amountAed * DISPLAY_CURRENCIES[currency].unitsPerAed;
}

export function formatMoney(amountAed: number, currency: DisplayCurrency, lang: Lang): string {
  const converted = convertFromAed(amountAed, currency);
  const formatted = new Intl.NumberFormat(lang === "ar" ? "ar-AE" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(converted);
  const definition = DISPLAY_CURRENCIES[currency];
  return `${formatted} ${lang === "ar" ? definition.symbolAr : definition.symbolEn}`;
}

interface CurrencyContextValue {
  currency: DisplayCurrency;
  setCurrency: (currency: DisplayCurrency) => void;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "AED",
  setCurrency: () => {},
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>("AED");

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

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
