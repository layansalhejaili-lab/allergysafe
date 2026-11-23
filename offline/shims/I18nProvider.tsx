/**
 * Offline stand-in for src/components/I18nProvider.tsx. The live site keeps the language in a
 * cookie read by the server; the offline file keeps it in memory + localStorage and updates
 * <html lang dir> itself. Same useI18n() API, so every screen is unchanged.
 */
import { useSyncExternalStore } from "react";
import { DICTS, type Locale } from "@/lib/i18n/dict";

const KEY = "allergysafe.offline.lang";
const listeners = new Set<() => void>();

function initial(): Locale {
  try {
    return window.localStorage.getItem(KEY) === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

let locale: Locale = initial();

export function applyLocale() {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
}

export function setOfflineLocale(next: Locale) {
  locale = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* storage blocked: still switches for this visit */
  }
  applyLocale();
  listeners.forEach((l) => l());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function I18nProvider({ children }: { locale?: Locale; children: React.ReactNode }) {
  return <>{children}</>;
}

export function useI18n() {
  const l = useSyncExternalStore(subscribe, () => locale, () => locale);
  return { locale: l, t: DICTS[l] };
}
