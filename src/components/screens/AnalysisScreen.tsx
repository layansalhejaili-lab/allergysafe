"use client";
import Link from "next/link";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import { chatStringsFor } from "@/lib/i18n/chatStrings";
import { useActive } from "@/lib/store";
import { AnalysisView } from "../AnalysisView";
import { ChatPanel } from "../ChatPanel";
import { useI18n } from "../I18nProvider";
import { TranslationBar, useRecipeText } from "./useRecipeText";

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** S3 (English) / S6 (Arabic RTL): saved recipe analysed against the CURRENT profile. */
export function AnalysisScreen({ id, chatMode, translationEnabled, model }: { id: string; chatMode: "ai" | "wizard" | "off"; translationEnabled: boolean; model: string }) {
  const { t, locale } = useI18n();
  const { profile, data } = useActive();
  const analysis = data?.analyses.find((x) => x.id === id);
  const tr = useRecipeText(analysis, translationEnabled);
  if (!profile || !data) return null;
  if (!analysis) return <NotSaved />;
  const result = analyzeIngredients(analysis.recipe.ingredients, profile, data.preferences, analysis.overrides);
  const profileChanged = !sameSet(analysis.allergiesSnapshot, profile.allergies) || analysis.otherSnapshot !== profile.other;
  const r = analysis.recipe;
  const context = () => ({
    recipe: { title: r.title, siteName: r.siteName, sourceUrl: r.sourceUrl, yield: r.yield, ingredients: r.ingredients, instructions: r.instructions },
    profile: { allergies: profile.allergies, other: profile.other, personalize: profile.personalize, rejectedSwaps: profile.rejectedSwaps },
    preferences: data.preferences.map((p) => ({ triggerKey: p.triggerKey, swapId: p.swapId, customText: p.customText, enabled: p.enabled })),
    overrides: analysis.overrides,
  });
  return (
    <div className="container wide">
      <AnalysisView
        t={t}
        locale={locale}
        analysisId={analysis.id}
        recipe={analysis.recipe}
        result={result}
        prefs={data.preferences}
        profileChanged={profileChanged}
        modifiedHref={`/analysis/${analysis.id}/recipe`}
        display={tr.display}
        translationBar={<TranslationBar status={tr.status} source={tr.source} toggle={tr.toggle} retry={tr.retry} />}
        chat={<ChatPanel context={context} s={chatStringsFor(t, model, chatMode)} enabled={chatMode !== "off"} />}
      />
    </div>
  );
}

export function NotSaved() {
  const { t, locale } = useI18n();
  return (
    <div className="container">
      <div className="card empty">
        <h1 style={{ fontSize: "1.3rem" }}>{locale === "ar" ? "لم نجد هذا التحليل" : "This analysis isn't saved here"}</h1>
        <p className="muted">
          {locale === "ar"
            ? "ربما حُذف، أو أنه محفوظ في ملف آخر أو على جهاز آخر."
            : "It may have been deleted, or it belongs to another profile or another device."}
        </p>
        <Link href="/history" className="btn btn-primary">{t.history.title}</Link>
      </div>
    </div>
  );
}
