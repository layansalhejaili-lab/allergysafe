import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnalysisView } from "@/components/AnalysisView";
import { ChatPanel } from "@/components/ChatPanel";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import { chatConfigured, CHAT_MODEL } from "@/lib/chat";
import { getAnalysis, getPreferences, requireProfile } from "@/lib/data";
import { chatStrings } from "@/lib/i18n/chatStrings";
import { getDict } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Allergen analysis" };

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** S3 (English) / S6 (Arabic, RTL): analysis of a stored recipe against the CURRENT profile. */
export default async function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await requireProfile(`/analysis/${id}`);
  const [analysis, prefs, { t, locale }] = await Promise.all([getAnalysis(id), getPreferences(), getDict()]);
  if (!analysis) notFound();
  const result = analyzeIngredients(analysis.recipe.ingredients, profile, prefs, analysis.overrides);
  const profileChanged = !sameSet(analysis.allergiesSnapshot, profile.allergies) || analysis.otherSnapshot !== profile.other;
  return (
    <div className="container wide">
      <AnalysisView
        t={t}
        locale={locale}
        analysisId={analysis.id}
        recipe={analysis.recipe}
        result={result}
        prefs={prefs}
        profileChanged={profileChanged}
        modifiedHref={`/analysis/${analysis.id}/recipe`}
        chat={<ChatPanel analysisId={analysis.id} s={chatStrings(t, CHAT_MODEL)} enabled={chatConfigured()} />}
      />
    </div>
  );
}
