import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModifiedView } from "@/components/ModifiedView";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import { buildModifiedRecipe } from "@/lib/allergens/modify";
import { getAnalysis, getPreferences, requireProfile } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Modified recipe" };

/** S4 — uses exactly the same analysis as S3, so swaps stay consistent between screens. */
export default async function ModifiedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await requireProfile(`/analysis/${id}/recipe`);
  const [analysis, prefs, { t, locale }] = await Promise.all([getAnalysis(id), getPreferences(), getDict()]);
  if (!analysis) notFound();
  const result = analyzeIngredients(analysis.recipe.ingredients, profile, prefs, analysis.overrides);
  const modified = buildModifiedRecipe(analysis.recipe.instructions, result, locale);
  return <ModifiedView t={t} locale={locale} recipe={analysis.recipe} modified={modified} backHref={`/analysis/${id}`} />;
}
