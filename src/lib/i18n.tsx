import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Lang = "ar" | "en";
export const LANG_STORAGE_KEY = "qurtas_lang";

export function langDir(lang: Lang): "rtl" | "ltr" {
  return lang === "ar" ? "rtl" : "ltr";
}

export function parseStoredLang(raw: string | null | undefined): Lang {
  return raw === "en" ? "en" : "ar";
}

export function localizedValue(
  lang: Lang,
  ar: string | null | undefined,
  en: string | null | undefined,
): string {
  const primary = (lang === "ar" ? ar : en)?.trim();
  if (primary) return primary;
  return ((lang === "ar" ? en : ar) ?? "").trim();
}

interface LangContextValue {
  lang: Lang;
  dir: "rtl" | "ltr";
  isAr: boolean;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
  t: (ar: string, en: string) => string;
  pick: (ar: string | null | undefined, en: string | null | undefined) => string;
}

const LangContext = createContext<LangContextValue>({
  lang: "ar",
  dir: "rtl",
  isAr: true,
  setLang: () => {},
  toggleLang: () => {},
  t: (ar) => ar,
  pick: (ar, en) => localizedValue("ar", ar, en),
});

function applyDocumentLang(lang: Lang) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.documentElement.dir = langDir(lang);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    let stored: Lang = "ar";
    try {
      stored = parseStoredLang(window.localStorage.getItem(LANG_STORAGE_KEY));
    } catch {
      stored = "ar";
    }
    setLangState(stored);
    applyDocumentLang(stored);
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    applyDocumentLang(next);
    void supabase.auth
      .getUser()
      .then(async ({ data }) => {
        if (!data.user) return;
        const result = await supabase
          .from("profiles")
          .update({ preferred_language: next })
          .eq("id", data.user.id);
        if (result.error) console.warn("Could not save member language preference");
      })
      .catch(() => {});
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  const value: LangContextValue = {
    lang,
    dir: langDir(lang),
    isAr: lang === "ar",
    setLang,
    toggleLang: () => setLang(lang === "ar" ? "en" : "ar"),
    t: (ar, en) => (lang === "ar" ? ar : en),
    pick: (ar, en) => localizedValue(lang, ar, en),
  };

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}
