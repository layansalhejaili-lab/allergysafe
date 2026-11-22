import { setLocale } from "@/lib/actions/locale";
import type { Locale } from "@/lib/i18n/dict";

/** EN ⇄ AR switch. The button text is in the target language so either reader can find it. */
export function LangToggle({ locale, label, text }: { locale: Locale; label: string; text: string }) {
  const target = locale === "ar" ? "en" : "ar";
  return (
    <form action={setLocale}>
      <input type="hidden" name="lang" value={target} />
      <button type="submit" className="lang-btn" lang={target} aria-label={label} title={label}>
        {text}
      </button>
    </form>
  );
}
