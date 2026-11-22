"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { analyzeIngredients, summarize, type Overrides } from "../allergens/analyze";
import { isAllergenId } from "../allergens/data";
import { SWAPS } from "../allergens/swaps";
import { getPreferences, getProfile } from "../data";
import { extractRecipe } from "../recipe/extract";
import { createClient } from "../supabase/server";

async function userOrLogin(next: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user: data.user };
}

/** S2 → extract the real recipe → S3 on success, S5 on any failure. */
export async function analyzeRecipe(formData: FormData) {
  const url = String(formData.get("url") ?? "").trim().slice(0, 2048);
  const { supabase, user } = await userOrLogin("/analyze");
  const result = await extractRecipe(url);
  if (!result.ok) {
    const q = new URLSearchParams({ reason: result.code, url });
    if (result.detail) q.set("detail", result.detail.slice(0, 120));
    redirect(`/analyze/error?${q.toString()}`);
  }
  const profile = await getProfile();
  const prefs = await getPreferences();
  const analysis = analyzeIngredients(result.recipe.ingredients, profile!, prefs);
  const { data, error } = await supabase
    .from("analyses")
    .insert({
      user_id: user.id,
      source_url: result.recipe.sourceUrl,
      recipe: result.recipe,
      allergies_snapshot: profile!.allergies,
      other_snapshot: profile!.other,
      summary: summarize(analysis),
      overrides: {},
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("save analysis failed", error?.code);
    redirect(`/analyze/error?${new URLSearchParams({ reason: "network", url, detail: "could not save" })}`);
  }
  revalidatePath("/history");
  redirect(`/analysis/${data.id}`);
}

async function updateOverrides(analysisId: string, change: (o: Overrides) => Overrides) {
  const { supabase } = await userOrLogin(`/analysis/${analysisId}`);
  const { data } = await supabase.from("analyses").select("overrides").eq("id", analysisId).maybeSingle();
  if (!data) return;
  const next = change((data.overrides as Overrides) ?? {});
  await supabase.from("analyses").update({ overrides: next }).eq("id", analysisId);
  revalidatePath(`/analysis/${analysisId}`);
  revalidatePath(`/analysis/${analysisId}/recipe`);
}

const intOf = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n < 500 ? n : -1;
};

/** "Use this" for one ingredient in this recipe (toggle). */
export async function acceptSwap(formData: FormData) {
  const id = String(formData.get("analysisId"));
  const index = intOf(formData.get("index"));
  const swapId = String(formData.get("swapId"));
  if (index < 0 || !SWAPS[swapId]) return;
  await updateOverrides(id, (o) => {
    const accepted = { ...(o.accepted ?? {}) };
    if (accepted[String(index)] === swapId) delete accepted[String(index)];
    else accepted[String(index)] = swapId;
    return { ...o, accepted };
  });
}

/** Marks a "check label" ingredient as checked by the user (or undoes it). */
export async function toggleChecked(formData: FormData) {
  const id = String(formData.get("analysisId"));
  const index = intOf(formData.get("index"));
  if (index < 0) return;
  await updateOverrides(id, (o) => {
    const set = new Set(o.checked ?? []);
    if (set.has(index)) set.delete(index);
    else set.add(index);
    return { ...o, checked: [...set] };
  });
}

/** User correction: the rules missed an allergen in this ingredient. */
export async function addManualFlag(formData: FormData) {
  const id = String(formData.get("analysisId"));
  const index = intOf(formData.get("index"));
  const allergen = String(formData.get("allergen"));
  if (index < 0 || !isAllergenId(allergen)) return;
  await updateOverrides(id, (o) => {
    const flags = (o.manualFlags ?? []).filter((f) => !(f.index === index && f.allergen === allergen));
    return { ...o, manualFlags: [...flags, { index, allergen }] };
  });
}

export async function removeManualFlag(formData: FormData) {
  const id = String(formData.get("analysisId"));
  const index = intOf(formData.get("index"));
  const allergen = String(formData.get("allergen"));
  await updateOverrides(id, (o) => ({
    ...o,
    manualFlags: (o.manualFlags ?? []).filter((f) => !(f.index === index && f.allergen === allergen)),
  }));
}

export async function deleteAnalysis(formData: FormData) {
  const id = String(formData.get("analysisId"));
  const { supabase } = await userOrLogin("/history");
  await supabase.from("analyses").delete().eq("id", id);
  revalidatePath("/history");
  redirect("/history?deleted=1");
}
