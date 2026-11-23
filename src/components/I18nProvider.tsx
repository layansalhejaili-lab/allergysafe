"use client";
import { createContext, useContext } from "react";
import { DICTS, type Locale } from "@/lib/i18n/dict";

const LocaleContext = createContext<Locale>("en");

/** Gives client components the locale chosen on the server (cookie), so both render the same text. */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useI18n() {
  const locale = useContext(LocaleContext);
  return { locale, t: DICTS[locale] };
}
