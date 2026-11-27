/**
 * Offline stand-in for src/components/screens/useAnalyzeUrl.ts.
 * The live site sends the link to /api/extract. The offline file has no server, so it:
 *  - checks the link format the same way (invalid → S5 "doesn't look like a web address");
 *  - opens one of the recipes captured earlier from real sites when the link matches;
 *  - otherwise goes to S5 with an honest "this demo file can't open new links" reason.
 * It never shows a sample recipe in place of a different link.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { analyzeIngredients } from "@/lib/allergens/analyze";
import type { ExtractResult } from "@/lib/recipe/types";
import { addAnalysis, useActive } from "@/lib/store";
import { socialPlatform } from "@/lib/recipe/social";
import { SAMPLES, sampleKey } from "../data/samples";

type OfflineResult = ExtractResult | { ok: false; code: "offline_demo"; detail?: string };

const PRIVATE = /^(localhost|.*\.local|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.0\.0\.0|\[?::1\]?$)/i;

function offlineExtract(input: string): OfflineResult {
  const raw = input.trim();
  if (!raw || raw.length > 2048 || /\s/.test(raw)) return { ok: false, code: "invalid_url" };
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false, code: "invalid_url" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false, code: "invalid_url", detail: "scheme" };
  if (url.username || url.password) return { ok: false, code: "invalid_url", detail: "credentials" };
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return { ok: false, code: "invalid_url", detail: "host" };
  if (PRIVATE.test(url.hostname)) return { ok: false, code: "private_address" };
  const social = socialPlatform(url.hostname);
  if (social) return { ok: false, code: "social_media", detail: social };
  const sample = SAMPLES.find((s) => sampleKey(new URL(s.recipe.sourceUrl)) === sampleKey(url));
  if (sample) return { ok: true, recipe: { ...sample.recipe } };
  return { ok: false, code: "offline_demo" };
}

export function useAnalyzeUrl() {
  const router = useRouter();
  const { profile, data } = useActive();
  const [pending, setPending] = useState(false);

  async function analyze(rawUrl: string) {
    const url = rawUrl.trim().slice(0, 2048);
    if (!profile || pending) return;
    setPending(true);
    // Short pause so the loading state is visible, as on the live site.
    await new Promise((r) => setTimeout(r, 700));
    const result = offlineExtract(url);
    if (!result.ok) {
      const q = new URLSearchParams({ reason: result.code, url });
      if (result.detail) q.set("detail", result.detail);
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
