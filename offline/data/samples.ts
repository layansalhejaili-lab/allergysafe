/**
 * Recipes captured from real public pages by AllergySafe's own extractor (/api/extract) on
 * 22 Nov 2026, so the offline demo file can run the real allergen rules without a server.
 * Images are dropped (they would be hot-linked). Nothing here is invented or edited.
 */
import type { ExtractResult, Recipe } from "@/lib/recipe/types";
import nutella from "./tamingtwins_com_nutella-cake_.json";
import pasta from "./budgetbytes_com_one-pot-creamy-cajun-chicken-pasta_.json";
import teaCake from "./al-ain_com_article_how-make-tea-cake.json";

function recipeOf(r: unknown): Recipe {
  const res = r as ExtractResult;
  if (!res.ok) throw new Error("A captured sample failed to extract; re-run the capture step.");
  return { ...res.recipe, image: null };
}

export const SAMPLES: { recipe: Recipe; lang: "en" | "ar" }[] = [
  { recipe: recipeOf(nutella), lang: "en" },
  { recipe: recipeOf(pasta), lang: "en" },
  { recipe: recipeOf(teaCake), lang: "ar" },
];

export const CAPTURED_ON = "2026-11-22";

/** Same page regardless of http/https, "www." or a trailing slash. */
export function sampleKey(u: URL): string {
  return `${u.hostname.replace(/^www\./, "").toLowerCase()}${decodeURI(u.pathname).replace(/\/+$/, "")}`;
}
