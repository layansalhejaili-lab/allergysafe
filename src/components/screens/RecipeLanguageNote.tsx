"use client";
import type { Locale } from "@/lib/i18n/dict";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";

/**
 * Recipe text is always shown in its ORIGINAL language, exactly as published (team decision,
 * 25 Nov 2026: no translation service). The interface itself is fully bilingual via the built-in
 * dictionaries. When the recipe's language differs from the interface, a note says so and suggests
 * the browser's own Translate feature. Allergen rules always run on this original text.
 */

/** "ar" when most letters in the title and ingredients are Arabic, otherwise "en". */
export function recipeLanguage(r: { title: string; ingredients: string[] }): Locale {
  const text = `${r.title} ${r.ingredients.join(" ")}`;
  const arabic = (text.match(/[؀-ۿ]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return arabic > latin ? "ar" : "en";
}

export function RecipeLanguageNote({ source }: { source: Locale }) {
  const { t, locale } = useI18n();
  if (source === locale) return null;
  const tr = t.analysis.tr;
  return (
    <div className="notice notice-info small" role="note">
      <Icon name="info" />
      <span>
        {tr.original(source === "ar" ? tr.langAr : tr.langEn)} {tr.browserHint}
      </span>
    </div>
  );
}
