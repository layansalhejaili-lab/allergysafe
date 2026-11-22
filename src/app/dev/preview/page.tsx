import { notFound } from "next/navigation";
import { AnalysisView } from "@/components/AnalysisView";
import { AppShell } from "@/components/AppShell";
import { ChatPanel } from "@/components/ChatPanel";
import { ModifiedView } from "@/components/ModifiedView";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import { buildModifiedRecipe } from "@/lib/allergens/modify";
import { CHAT_MODEL } from "@/lib/chat";
import { chatStrings } from "@/lib/i18n/chatStrings";
import { getDict } from "@/lib/i18n/server";
import { extractRecipe } from "@/lib/recipe/extract";

/**
 * DEVELOPMENT ONLY (404 in production). Renders S3/S4 for a real URL with a profile given in
 * the query string, without an account, so the team can check layouts before Supabase is set up.
 * Buttons are disabled here because nothing is saved. Example:
 * /dev/preview?url=https://www.tamingtwins.com/nutella-cake/&a=hazelnut,dairy&view=analysis
 */
export default async function Preview({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const q = await searchParams;
  const { t, locale } = await getDict();
  const r = await extractRecipe(q.url ?? "");
  if (!r.ok) {
    return <AppShell t={t} locale={locale} displayName="Preview"><p>Extraction failed: {r.code} {r.detail}</p></AppShell>;
  }
  const profile = { allergies: (q.a ?? "").split(",").filter(Boolean), other: q.other ?? "", personalize: true, rejectedSwaps: [] };
  const result = analyzeIngredients(r.recipe.ingredients, profile, []);
  const body =
    q.view === "recipe" ? (
      <ModifiedView t={t} locale={locale} recipe={r.recipe} modified={buildModifiedRecipe(r.recipe.instructions, result, locale)} backHref="#" />
    ) : (
      <div className="container wide">
        <AnalysisView t={t} locale={locale} analysisId="preview" recipe={r.recipe} result={result} prefs={[]} profileChanged={false} readOnly
          modifiedHref={`/dev/preview?${new URLSearchParams({ ...(q as Record<string, string>), view: "recipe" })}`}
          chat={<ChatPanel analysisId="preview" s={chatStrings(t, CHAT_MODEL)} enabled={false} />} />
      </div>
    );
  return <AppShell t={t} locale={locale} displayName="Preview">{body}</AppShell>;
}
