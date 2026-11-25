import "server-only";
import { ChatError } from "./ai";
import { deeplConfigured, deeplTranslate } from "./deepl";

/**
 * Machine translation of recipe text (title, ingredient lines, steps) between English and Arabic,
 * shown when the recipe's language differs from the interface language.
 *
 * Team decision (25 Nov 2026): translation is SEPARATE from the Gemini chat and uses DeepL, a dedicated
 * translation service, because the Gemini free tier was often overloaded in live tests (TEST-RESULTS Run 6).
 * The interface itself (buttons, headings, warnings) is translated by the built-in dictionaries and
 * needs no API. Allergen detection always runs on the ORIGINAL text; the translation is display only.
 *
 * All-or-nothing: if any line fails a check, the whole translation is rejected and the page shows the
 * original with a warning and Try again. A partial translation is never shown as a translation.
 */
export type RecipeText = { title: string; ingredients: string[]; instructions: string[] };

/** Stored with each cached translation so translations made by the old Gemini path are not reused. */
export const TRANSLATION_ENGINE = "deepl-1";

export const translationConfigured = deeplConfigured;

const ARABIC = /[؀-ۿ]/;
const LETTERS = /\p{L}/u;

/**
 * True when the output really is in the target language: same number of lines, no line emptied, and
 * at least 80% of lines that contain words were changed into the target script. (Gemini once returned
 * English lines unchanged under a "machine translation" label; this check stops that from being shown.)
 */
export function looksTranslated(src: RecipeText, out: RecipeText, target: "en" | "ar"): boolean {
  if (out.ingredients.length !== src.ingredients.length || out.instructions.length !== src.instructions.length) return false;
  const srcAll = [src.title, ...src.ingredients, ...src.instructions];
  const outAll = [out.title, ...out.ingredients, ...out.instructions];
  if (outAll.some((x, i) => !x.trim() && srcAll[i].trim())) return false;
  const pairs = srcAll.map((a, i) => [a, outAll[i]]).filter(([a]) => LETTERS.test(a.replace(/\d/g, "")));
  if (!pairs.length) return true;
  const ok = pairs.filter(([a, b]) => b.trim() !== a.trim() && (target === "ar" ? ARABIC.test(b) : !ARABIC.test(b))).length;
  return ok / pairs.length >= 0.8;
}

export async function translateRecipe(text: RecipeText, target: "en" | "ar"): Promise<RecipeText & { engine: string }> {
  if (!translationConfigured()) throw new ChatError("not_configured");
  const source = target === "ar" ? "en" : "ar";
  const translated = await deeplTranslate([text.title, ...text.ingredients, ...text.instructions], source, target);
  const out: RecipeText = {
    title: translated[0],
    ingredients: translated.slice(1, 1 + text.ingredients.length),
    instructions: translated.slice(1 + text.ingredients.length),
  };
  if (!looksTranslated(text, out, target)) {
    console.error("translation rejected: not in target language");
    throw new ChatError("bad_output", "not_translated");
  }
  return { ...out, engine: TRANSLATION_ENGINE };
}
