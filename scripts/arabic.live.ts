/** Live check: real Arabic recipes → extraction + Arabic allergen detection. Run: npx vitest run scripts/arabic.live.ts --reporter=verbose */
import { it } from "vitest";
import { analyzeIngredients } from "../src/lib/allergens/analyze";
import { extractRecipe } from "../src/lib/recipe/extract";

const URLS = (process.env.AR_URLS ?? [
  "https://www.atyabtabkha.com/recipe/%d8%a8%d8%b3%d8%a8%d9%88%d8%b3%d8%a9-%d8%a8%d8%a7%d9%84%d8%ad%d9%84%d9%8a%d8%a8-%d8%a7%d9%84%d9%85%d9%83%d8%ab%d9%81-%d8%a7%d9%84%d9%85%d8%ad%d9%84%d9%89",
  "https://www.atyabtabkha.com/recipe/%d8%a8%d8%a7%d9%84%d9%81%d9%8a%d8%af%d9%8a%d9%88%d8%8c-%d8%b3%d9%84%d8%b7%d8%a9-%d8%a7%d9%84%d8%ad%d9%84%d9%88%d9%85",
].join("\n")).split(/\s+/).filter(Boolean);

it("Arabic recipes", async () => {
  for (const url of URLS) {
    const r = await extractRecipe(url);
    if (!r.ok) { console.log(`FAIL ${decodeURI(url)} → ${r.code} ${r.detail ?? ""}`); continue; }
    const a = analyzeIngredients(r.recipe.ingredients, { allergies: ["gluten", "dairy", "eggs", "hazelnut"], other: "sesame, peanut", personalize: true, rejectedSwaps: [] }, []);
    console.log(`OK   ${r.recipe.title} (${r.recipe.siteName}) · ${r.recipe.ingredients.length} ingredients · ${r.recipe.instructions.length} steps`);
    for (const i of a.ingredients) console.log(`     ${i.status === "none" ? "  " : i.status === "likely" ? "✕ " : "? "}${i.text}${i.flags.length ? "  ← " + i.flags.map((f) => `${f.allergen}:${f.level}(${f.term})`).join(", ") : ""}`);
  }
}, 120_000);
