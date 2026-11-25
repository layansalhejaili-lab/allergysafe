"use client";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import { buildModifiedRecipe } from "@/lib/allergens/modify";
import { useActive } from "@/lib/store";
import { useI18n } from "../I18nProvider";
import { ModifiedView } from "../ModifiedView";
import { NotSaved } from "./AnalysisScreen";
import { recipeLanguage, RecipeLanguageNote } from "./RecipeLanguageNote";

/** S4 — uses exactly the same analysis as S3, so swaps stay consistent between screens. */
export function ModifiedScreen({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const { profile, data } = useActive();
  const analysis = data?.analyses.find((x) => x.id === id);
  if (!profile || !data) return null;
  if (!analysis) return <NotSaved />;
  const result = analyzeIngredients(analysis.recipe.ingredients, profile, data.preferences, analysis.overrides);
  const modified = buildModifiedRecipe(analysis.recipe.instructions, result, locale);
  return (
    <ModifiedView t={t} locale={locale} recipe={analysis.recipe} modified={modified} backHref={`/analysis/${id}`}
      recipeLang={recipeLanguage(analysis.recipe)} languageNote={<RecipeLanguageNote source={recipeLanguage(analysis.recipe)} />} />
  );
}
