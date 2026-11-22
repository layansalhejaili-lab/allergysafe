/**
 * Live extraction check against real public pages (network required).
 * Run: npm run check:urls
 * Prints what was extracted so a teammate can compare it with the source page by eye.
 * This is evidence for the M3 report; results depend on each site on the day it runs.
 */
import { it } from "vitest";
import { extractRecipe } from "../src/lib/recipe/extract";

const URLS = (process.env.CHECK_URLS ?? [
  "https://www.tamingtwins.com/nutella-cake/",
  "https://www.bbcgoodfood.com/recipes/banana-bread",
  "https://www.seriouseats.com/the-food-lab-best-chocolate-chip-cookie-recipe",
  "https://www.budgetbytes.com/one-pot-creamy-cajun-chicken-pasta/",
  "https://www.kingarthurbaking.com/recipes/classic-birthday-cake-recipe",
  "https://www.allrecipes.com/recipe/10813/best-chocolate-chip-cookies/",
  "https://www.simplyrecipes.com/recipes/banana_bread/",
  "https://www.recipetineats.com/chocolate-cake/",
  "https://en.wikipedia.org/wiki/Banana_bread",
  "https://www.bbcgoodfood.com/this-page-does-not-exist-123",
  "htp:/not-a-url",
].join("\n")).split(/\s+/).filter(Boolean);

it("extracts recipes from live sites", async () => {
  for (const url of URLS) {
    const t = Date.now();
    const r = await extractRecipe(url);
    const ms = Date.now() - t;
    if (r.ok) {
      const x = r.recipe;
      console.log(`OK   ${url}\n     "${x.title}" · ${x.siteName} · ${x.ingredients.length} ingredients · ${x.instructions.length} steps · ${x.extractedWith} · ${ms}ms\n     first: ${x.ingredients[0]} | step1: ${(x.instructions[0] ?? "").slice(0, 70)}`);
    } else {
      console.log(`FAIL ${url}\n     ${r.code}${r.detail ? ` (${r.detail})` : ""} · ${ms}ms`);
    }
  }
}, 300_000);
