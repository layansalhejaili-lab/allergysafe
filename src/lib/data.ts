import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Overrides, PreferenceInput, ProfileInput } from "./allergens/analyze";
import type { Recipe } from "./recipe/types";
import { supabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";

export interface Profile extends ProfileInput {
  id: string;
  displayName: string;
  email: string;
}

export interface StoredAnalysis {
  id: string;
  sourceUrl: string;
  recipe: Recipe;
  allergiesSnapshot: string[];
  otherSnapshot: string;
  summary: { likely?: number; check?: number; allergens?: string[]; flaggedExamples?: string[] };
  overrides: Overrides;
  createdAt: string;
}

export interface StoredPreference extends PreferenceInput {
  id: string;
  ingredientLabel: string;
  createdAt: string;
}

/** Returns the verified user (checked with Supabase Auth), or null. */
export const getUser = cache(async () => {
  if (!supabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

export async function requireUser(next = "/analyze") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, allergies, other_allergies, personalize, rejected_swaps")
    .eq("id", user.id)
    .maybeSingle();
  return {
    id: user.id,
    email: user.email ?? "",
    displayName: data?.display_name ?? (user.user_metadata?.display_name as string) ?? "",
    allergies: data?.allergies ?? [],
    other: data?.other_allergies ?? "",
    personalize: data?.personalize ?? true,
    rejectedSwaps: data?.rejected_swaps ?? [],
  };
});

export async function requireProfile(next = "/analyze"): Promise<Profile> {
  await requireUser(next);
  const p = await getProfile();
  if (!p) redirect(`/login?next=${encodeURIComponent(next)}`);
  return p;
}

export async function getPreferences(): Promise<StoredPreference[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("preferences")
    .select("id, trigger_key, ingredient_label, swap_id, custom_text, enabled, created_at")
    .order("created_at", { ascending: false });
  return (data ?? []).map((r) => ({
    id: r.id,
    triggerKey: r.trigger_key,
    ingredientLabel: r.ingredient_label,
    swapId: r.swap_id,
    customText: r.custom_text,
    enabled: r.enabled,
    createdAt: r.created_at,
  }));
}

type AnalysisRow = {
  id: string;
  source_url: string;
  recipe: Recipe;
  allergies_snapshot: string[];
  other_snapshot: string;
  summary: StoredAnalysis["summary"];
  overrides: Overrides | null;
  created_at: string;
};

const toAnalysis = (r: AnalysisRow): StoredAnalysis => ({
  id: r.id,
  sourceUrl: r.source_url,
  recipe: r.recipe,
  allergiesSnapshot: r.allergies_snapshot ?? [],
  otherSnapshot: r.other_snapshot ?? "",
  summary: r.summary ?? {},
  overrides: r.overrides ?? {},
  createdAt: r.created_at,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getAnalysis(id: string): Promise<StoredAnalysis | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("analyses")
    .select("id, source_url, recipe, allergies_snapshot, other_snapshot, summary, overrides, created_at")
    .eq("id", id)
    .maybeSingle();
  return data ? toAnalysis(data as AnalysisRow) : null;
}

export async function listAnalyses(): Promise<StoredAnalysis[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("analyses")
    .select("id, source_url, recipe, allergies_snapshot, other_snapshot, summary, overrides, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((r) => toAnalysis(r as AnalysisRow));
}
