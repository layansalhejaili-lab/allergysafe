"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import type { ExtractResult } from "@/lib/recipe/types";
import { addAnalysis, useActive } from "@/lib/store";

/**
 * S2/S5 → server extraction (/api/extract) → S3 on success, S5 with the exact reason on failure.
 * The recipe is saved to this profile's local history only after a real extraction succeeds.
 */
export function useAnalyzeUrl() {
  const router = useRouter();
  const { profile, data } = useActive();
  const [pending, setPending] = useState(false);

  async function analyze(rawUrl: string) {
    const url = rawUrl.trim().slice(0, 2048);
    if (!profile || pending) return;
    setPending(true);
    let result: ExtractResult;
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      result = (await res.json()) as ExtractResult;
    } catch {
      result = { ok: false, code: "network", detail: "offline" };
    }
    if (!result.ok) {
      const q = new URLSearchParams({ reason: result.code, url });
      if (result.detail) q.set("detail", result.detail.slice(0, 120));
      router.push(`/analyze/error?${q.toString()}`);
      setPending(false);
      return;
    }
    const analysis = analyzeIngredients(result.recipe.ingredients, profile, data?.preferences ?? []);
    const id = addAnalysis({
      recipe: result.recipe,
      allergiesSnapshot: profile.allergies,
      otherSnapshot: profile.other,
      summary: { likely: analysis.counts.likely, check: analysis.counts.check },
    });
    router.push(`/analysis/${id}`);
  }

  return { analyze, pending };
}
