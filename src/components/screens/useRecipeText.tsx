"use client";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/dict";
import { setTranslation, type RecipeText, type StoredAnalysis } from "@/lib/store";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";

/** "ar" when most letters in the title and ingredients are Arabic, otherwise "en". */
export function recipeLanguage(r: { title: string; ingredients: string[] }): Locale {
  const text = `${r.title} ${r.ingredients.join(" ")}`;
  const arabic = (text.match(/[؀-ۿ]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return arabic > latin ? "ar" : "en";
}

type Status = "same" | "loading" | "translated" | "original" | "failed" | "unavailable";

/**
 * When the recipe's language differs from the interface language, translate its text (once, cached in
 * the profile's history) so the whole page reads in one language. Allergen rules always run on the
 * original text; this only changes what is displayed, and the user can switch back to the original.
 */
/** Must match TRANSLATION_ENGINE in src/lib/translate.ts; older cached translations (Gemini) are ignored. */
const ENGINE = "deepl-1";

export function useRecipeText(analysis: StoredAnalysis | undefined, translationEnabled: boolean) {
  const aiEnabled = translationEnabled;
  const { locale } = useI18n();
  const [showOriginal, setShowOriginal] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const source = analysis ? recipeLanguage(analysis.recipe) : locale;
  const needed = !!analysis && source !== locale;
  const stored = analysis?.translations?.[locale];
  const cached = stored?.engine === ENGINE ? stored : undefined;

  async function run() {
    if (!analysis) return;
    setState("loading");
    const r = analysis.recipe;
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: locale, recipe: { title: r.title, ingredients: r.ingredients, instructions: r.instructions } }),
      });
      const d = await res.json();
      if (!res.ok || !d.translation) throw new Error(d.error ?? "failed");
      setTranslation(analysis.id, locale, d.translation as RecipeText);
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  useEffect(() => {
    if (needed && aiEnabled && !cached && state === "idle") run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needed, aiEnabled, cached, locale, analysis?.id]);

  let status: Status = "same";
  if (needed) {
    if (!aiEnabled) status = "unavailable";
    else if (cached) status = showOriginal ? "original" : "translated";
    else status = state === "failed" ? "failed" : "loading";
  }
  const display: RecipeText | null = status === "translated" && cached ? cached : null;
  return { display, status, source, toggle: () => setShowOriginal((v) => !v), retry: run };
}

export function TranslationBar({ status, source, toggle, retry }: Pick<ReturnType<typeof useRecipeText>, "status" | "source" | "toggle" | "retry">) {
  const { t } = useI18n();
  const tr = t.analysis.tr;
  if (status === "same") return null;
  const lang = source === "ar" ? tr.langAr : tr.langEn;
  return (
    <div className={`notice ${status === "failed" ? "notice-warn" : "notice-info"} small`} role="status">
      <Icon name={status === "loading" ? "refresh" : status === "failed" ? "alert" : "info"} label={status === "failed" ? "⚠" : undefined} />
      <div className="stack" style={{ gap: 6 }}>
        <span>
          {tr.original(lang)}{" "}
          {status === "loading" && tr.translating}
          {status === "translated" && tr.translated}
          {status === "unavailable" && tr.unavailable}
          {status === "failed" && tr.failed}
        </span>
        <div className="row">
          {(status === "translated" || status === "original") && (
            <button type="button" className="btn btn-quiet btn-sm" onClick={toggle} aria-pressed={status === "original"}>
              {status === "translated" ? tr.showOriginal : tr.showTranslation}
            </button>
          )}
          {status === "failed" && <button type="button" className="btn btn-secondary btn-sm" onClick={retry}><Icon name="refresh" size={16} /> {tr.retry}</button>}
        </div>
      </div>
    </div>
  );
}
