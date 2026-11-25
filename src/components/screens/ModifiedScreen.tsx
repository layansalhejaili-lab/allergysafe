"use client";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import { buildModifiedRecipe } from "@/lib/allergens/modify";
import { useActive } from "@/lib/store";
import { useI18n } from "../I18nProvider";
import { ModifiedView } from "../ModifiedView";
import { NotSaved } from "./AnalysisScreen";
import { TranslationBar, useRecipeText } from "./useRecipeText";

/** S4 — uses exactly the same analysis as S3, so swaps stay consistent between screens. */
export function ModifiedScreen({ id, translationEnabled }: { id: string; translationEnabled: boolean }) {
  const { t, locale } = useI18n();
  const { profile, data } = useActive();
  const analysis = data?.analyses.find((x) => x.id === id);
  const tr = useRecipeText(analysis, translationEnabled);
  if (!profile || !data) return null;
  if (!analysis) return <NotSaved />;
  const result = analyzeIngredients(analysis.recipe.ingredients, profile, data.preferences, analysis.overrides);
  const modified = buildModifiedRecipe(analysis.recipe.instructions, result, locale);
  return (
    <ModifiedView t={t} locale={locale} recipe={analysis.recipe} modified={modified} backHref={`/analysis/${id}`}
      display={tr.display} translationBar={<TranslationBar status={tr.status} source={tr.source} toggle={tr.toggle} retry={tr.retry} />} />
  );
}
