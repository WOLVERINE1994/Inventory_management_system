"use client";

import { createContext, useContext } from "react";
import { localeCode, translate, type Locale } from "@/i18n/translations";

const LanguageContext = createContext<Locale>("en");

export function LanguageProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LanguageContext.Provider value={locale}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const locale = useContext(LanguageContext);
  return { locale, localeCode: localeCode(locale), t: (key: string, fallback?: string) => translate(locale, key, fallback) };
}
