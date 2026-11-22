"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SWAPS, SWAPS_BY_TRIGGER } from "../allergens/swaps";
import { createClient } from "../supabase/server";

async function ctx() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, user: data.user };
}

function refresh(analysisId?: FormDataEntryValue | null) {
  revalidatePath("/saved");
  if (typeof analysisId === "string" && analysisId) {
    revalidatePath(`/analysis/${analysisId}`);
    revalidatePath(`/analysis/${analysisId}/recipe`);
  }
}

/** Opt-in: save a swap (or the user's own text) as the preferred replacement for an ingredient type. */
export async function savePreference(formData: FormData) {
  const triggerKey = String(formData.get("triggerKey") ?? "");
  const swapId = formData.get("swapId") ? String(formData.get("swapId")) : null;
  const customText = String(formData.get("customText") ?? "").trim().slice(0, 120) || null;
  const label = String(formData.get("label") ?? "").slice(0, 120);
  if (!(triggerKey in SWAPS_BY_TRIGGER)) return;
  if (swapId && !SWAPS[swapId]) return;
  if (!swapId && !customText) return;
  const { supabase, user } = await ctx();
  await supabase.from("preferences").upsert(
    { user_id: user.id, trigger_key: triggerKey, swap_id: swapId, custom_text: swapId ? null : customText, ingredient_label: label, enabled: true },
    { onConflict: "user_id,trigger_key" },
  );
  refresh(formData.get("analysisId"));
}

export async function setPreferenceEnabled(formData: FormData) {
  const id = String(formData.get("id"));
  const enabled = formData.get("enabled") === "true";
  const { supabase } = await ctx();
  await supabase.from("preferences").update({ enabled }).eq("id", id);
  refresh();
}

export async function removePreference(formData: FormData) {
  const id = String(formData.get("id"));
  const triggerKey = String(formData.get("triggerKey") ?? "");
  const { supabase } = await ctx();
  if (id) await supabase.from("preferences").delete().eq("id", id);
  else if (triggerKey) await supabase.from("preferences").delete().eq("trigger_key", triggerKey);
  refresh(formData.get("analysisId"));
}

/** Reject a swap: hidden from future suggestions until restored (Adaptive correction). */
export async function rejectSwap(formData: FormData) {
  const swapId = String(formData.get("swapId"));
  if (!SWAPS[swapId]) return;
  const { supabase, user } = await ctx();
  const { data } = await supabase.from("profiles").select("rejected_swaps").eq("id", user.id).maybeSingle();
  const set = new Set<string>(data?.rejected_swaps ?? []);
  set.add(swapId);
  await supabase.from("profiles").update({ rejected_swaps: [...set] }).eq("id", user.id);
  // A rejected swap can't stay as the saved choice.
  await supabase.from("preferences").delete().eq("swap_id", swapId);
  refresh(formData.get("analysisId"));
}

export async function restoreSwap(formData: FormData) {
  const swapId = String(formData.get("swapId"));
  const { supabase, user } = await ctx();
  const { data } = await supabase.from("profiles").select("rejected_swaps").eq("id", user.id).maybeSingle();
  const next = (data?.rejected_swaps ?? []).filter((s: string) => s !== swapId);
  await supabase.from("profiles").update({ rejected_swaps: next }).eq("id", user.id);
  refresh(formData.get("analysisId"));
}
