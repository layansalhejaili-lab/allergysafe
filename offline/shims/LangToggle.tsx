/** Offline stand-in for src/components/LangToggle.tsx (the live one is a server-action form). */
import type { Locale } from "@/lib/i18n/dict";
import { setOfflineLocale } from "./I18nProvider";

export function LangToggle({ locale, label, text }: { locale: Locale; label: string; text: string }) {
  const target: Locale = locale === "ar" ? "en" : "ar";
  return (
    <form onSubmit={(e) => { e.preventDefault(); setOfflineLocale(target); }}>
      <button type="submit" className="lang-btn" lang={target} aria-label={label} title={label}>
        {text}
      </button>
    </form>
  );
}
