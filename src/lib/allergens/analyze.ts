import {
  ALLERGENS,
  ALLERGEN_BY_ID,
  type AllergenId,
  type Level,
  type Localized,
  isAllergenId,
} from "./data";
import { SWAPS, SWAPS_BY_TRIGGER, type Swap } from "./swaps";

export interface ProfileInput {
  allergies: string[];
  other: string;
  personalize: boolean;
  rejectedSwaps: string[];
}

export interface PreferenceInput {
  triggerKey: string;
  swapId: string | null;
  customText: string | null;
  enabled: boolean;
}

export interface Overrides {
  /** ingredient index → swap id chosen with "Use this" for this recipe only */
  accepted?: Record<string, string>;
  /** allergens the user says the rules missed */
  manualFlags?: { index: number; allergen: AllergenId }[];
  /** "check label" items the user has marked as checked */
  checked?: number[];
}

export interface Flag {
  allergen: AllergenId;
  level: Level | "manual";
  term: string;
  /** shorter words from the same rule found inside the matched term (used to rewrite steps) */
  stepTerms?: string[];
  triggerKey: string;
  why?: Localized;
  /** true when the recipe line itself says e.g. "dairy-free" */
  saysFreeFrom?: boolean;
}

export interface SwapOption {
  swap: Swap;
  source: "saved" | "default";
  /** user's allergens this swap often contains, depending on the product */
  oftenWarning: AllergenId[];
}

export type IngredientStatus = "likely" | "check" | "checked" | "none";

export type Chosen =
  | { kind: "swap"; swap: Swap; source: "accepted" | "saved" | "default" }
  | { kind: "custom"; text: string }
  | null;

export interface IngredientResult {
  index: number;
  text: string;
  flags: Flag[];
  status: IngredientStatus;
  triggerKeys: string[];
  swaps: SwapOption[];
  customPreference: string | null;
  chosen: Chosen;
  noSwapReason: "none_known" | "all_conflict" | null;
}

export interface AnalysisResult {
  activeAllergens: AllergenId[];
  unknownOther: string[];
  personalized: boolean;
  ingredients: IngredientResult[];
  counts: { likely: number; check: number; checked: number };
}

export interface AnalysisSummary {
  likely: number;
  check: number;
  allergens: AllergenId[];
  flaggedExamples: string[];
}

// ---------- text helpers ----------

const AR_LETTER = "\\u0621-\\u064a";
const HAS_ARABIC = /[\u0600-\u06ff]/;

/** Folds Arabic spelling variants so matching ignores them: diacritics, tatweel, hamza forms, ة/ه, ى/ي. */
export function foldArabic(text: string): string {
  return text
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0649/g, "\u064a")
    .replace(/\u0624/g, "\u0648")
    .replace(/\u0626/g, "\u064a");
}

export function normalize(text: string): string {
  return foldArabic(
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .normalize("NFC"),
  )
    .replace(/[‘’`´]/g, "'")
    .replace(/[‐-―]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Regex source for one dictionary term.
 * English: whole word, optional plural "s"/"es".
 * Arabic: whole word, with the attached prefixes و ف ب ل ك and/or the article ال
 * (e.g. "والزبدة", "بالبيض"), and common endings (ة/ه, ات, ين, ان) — but not longer
 * words, so "بيض" (eggs) does not match "بيضاء" (white).
 */
export function termPattern(term: string): string {
  const t = escapeRegExp(normalize(term));
  if (HAS_ARABIC.test(term)) {
    return `(?<![${AR_LETTER}])(?:[وفبلك]?ال|لل|[وفبلك])?${t}(?:ات|ه|ين|ان|يه)?(?![${AR_LETTER}])`;
  }
  return `(?<![a-z0-9])${t}(?:e?s)?(?![a-z0-9])`;
}

const termRegexCache = new Map<string, RegExp>();

/** Matches a whole word or phrase in normalized text (English or Arabic). */
export function termRegex(term: string, flags = ""): RegExp {
  const cacheKey = `${term}|${flags}`;
  let re = termRegexCache.get(cacheKey);
  if (!re) {
    re = new RegExp(termPattern(term), flags);
    termRegexCache.set(cacheKey, re);
  }
  return re;
}

// ---------- "Other" allergy parsing ----------

export function parseOther(other: string): { mapped: AllergenId[]; unknown: string[] } {
  const mapped = new Set<AllergenId>();
  const unknown: string[] = [];
  const parts = other
    .split(/[,،;\n/]|\band\b|\s+و(?=\S)/i)
    .map((p) => p.trim().replace(/^و(?=\S{3,})/, ""))
    .filter((p) => p.length > 0)
    .slice(0, 12);
  for (const raw of parts) {
    const p = normalize(raw).replace(/\s*allerg(y|ies|ic)\s*$/, "").trim();
    if (!p) continue;
    const bare = p.replace(/^ال/, "");
    const hit = ALLERGENS.find((a) => a.aliases.some((alias) => {
      const n = normalize(alias);
      return n === p || n.replace(/^ال/, "") === bare;
    }));
    if (hit) mapped.add(hit.id);
    else unknown.push(raw.slice(0, 40));
  }
  return { mapped: [...mapped], unknown };
}

export function activeAllergens(profile: ProfileInput): { ids: AllergenId[]; unknown: string[] } {
  const ids = new Set<AllergenId>(profile.allergies.filter(isAllergenId));
  const { mapped, unknown } = parseOther(profile.other ?? "");
  mapped.forEach((m) => ids.add(m));
  // Hazelnut is a tree nut, but users who pick only "Hazelnut" asked about hazelnut.
  return { ids: ALLERGENS.map((a) => a.id).filter((id) => ids.has(id)), unknown };
}

// ---------- matching ----------

const LEVEL_RANK: Record<Flag["level"], number> = { manual: 3, likely: 2, check: 1 };

export function matchLine(line: string, allergen: AllergenId): Flag | null {
  const def = ALLERGEN_BY_ID[allergen];
  let text = normalize(line);
  for (const phrase of def.except) text = text.replace(termRegex(phrase, "g"), " ");
  let best: Flag | null = null;
  for (const rule of def.rules) {
    // Prefer the longest matching term so "peanut butter" beats "peanut".
    const terms = [...rule.terms].sort((a, b) => b.length - a.length);
    const term = terms.find((t) => termRegex(t).test(text));
    if (!term) continue;
    const nTerm = normalize(term);
    const stepTerms = rule.terms.filter((t) => termRegex(t).test(nTerm));
    const candidate: Flag = { allergen, level: rule.level, term, stepTerms, triggerKey: rule.key, why: rule.why };
    if (
      !best ||
      LEVEL_RANK[candidate.level] > LEVEL_RANK[best.level] ||
      (LEVEL_RANK[candidate.level] === LEVEL_RANK[best.level] && candidate.term.length > best.term.length)
    ) {
      best = candidate;
    }
  }
  if (best && best.level === "likely") {
    const original = normalize(line);
    if (def.freeFrom.some((p) => termRegex(p).test(original))) {
      best = {
        ...best,
        level: "check",
        saysFreeFrom: true,
        why: {
          en: "The recipe describes this as free from it. Confirm on the product label.",
          ar: "تصف الوصفة هذا المكوّن بأنه خالٍ منه. تحقّق من ملصق المنتج.",
        },
      };
    }
  }
  return best;
}

// ---------- main analysis ----------

export function analyzeIngredients(
  ingredients: string[],
  profile: ProfileInput,
  preferences: PreferenceInput[],
  overrides: Overrides = {},
): AnalysisResult {
  const { ids: active, unknown } = activeAllergens(profile);
  const activeSet = new Set(active);
  const personalized = profile.personalize !== false;
  const rejected = new Set(personalized ? profile.rejectedSwaps ?? [] : []);
  const prefs = personalized ? preferences.filter((p) => p.enabled) : [];
  const checked = new Set(overrides.checked ?? []);

  const results: IngredientResult[] = ingredients.map((text, index) => {
    const flags: Flag[] = [];
    for (const id of active) {
      const f = matchLine(text, id);
      if (f) flags.push(f);
    }
    for (const m of overrides.manualFlags ?? []) {
      if (m.index === index && activeSet.has(m.allergen) && !flags.some((f) => f.allergen === m.allergen && f.level !== "check")) {
        const i = flags.findIndex((f) => f.allergen === m.allergen);
        const manual: Flag = { allergen: m.allergen, level: "manual", term: "", triggerKey: "" };
        if (i >= 0) flags[i] = manual;
        else flags.push(manual);
      }
    }

    const strong = flags.filter((f) => f.level !== "check");
    let status: IngredientStatus = "none";
    if (strong.length) status = "likely";
    else if (flags.length) status = checked.has(index) ? "checked" : "check";

    const triggerKeys = [...new Set(strong.map((f) => f.triggerKey).filter(Boolean))];

    // Candidate swaps from every strong flag's trigger.
    const candidateIds = [...new Set(triggerKeys.flatMap((k) => SWAPS_BY_TRIGGER[k] ?? []))];
    const safe = candidateIds
      .map((id) => SWAPS[id])
      .filter((sw): sw is Swap => !!sw && !sw.contains.some((a) => activeSet.has(a)));
    const allowed = safe.filter((sw) => !rejected.has(sw.id));

    const pref = prefs.find((p) => triggerKeys.includes(p.triggerKey));
    const savedSwapId = pref?.swapId && allowed.some((sw) => sw.id === pref.swapId) ? pref.swapId : null;

    const swaps: SwapOption[] = allowed
      .map((sw) => ({
        swap: sw,
        source: (sw.id === savedSwapId ? "saved" : "default") as SwapOption["source"],
        oftenWarning: sw.often.filter((a) => activeSet.has(a)),
      }))
      .sort((a, b) => (a.source === "saved" ? -1 : 0) - (b.source === "saved" ? -1 : 0));

    const customPreference = pref?.customText?.trim() ? pref.customText.trim() : null;

    let chosen: Chosen = null;
    const acceptedId = overrides.accepted?.[String(index)];
    const accepted = acceptedId ? swaps.find((o) => o.swap.id === acceptedId) : undefined;
    if (status === "likely") {
      if (accepted) chosen = { kind: "swap", swap: accepted.swap, source: "accepted" };
      else if (customPreference) chosen = { kind: "custom", text: customPreference };
      else if (swaps[0]) chosen = { kind: "swap", swap: swaps[0].swap, source: swaps[0].source };
    }

    let noSwapReason: IngredientResult["noSwapReason"] = null;
    if (status === "likely" && swaps.length === 0 && !customPreference) {
      noSwapReason = candidateIds.length > 0 && safe.length === 0 ? "all_conflict" : "none_known";
    }

    return { index, text, flags, status, triggerKeys, swaps, customPreference, chosen, noSwapReason };
  });

  const counts = {
    likely: results.filter((r) => r.status === "likely").length,
    check: results.filter((r) => r.status === "check").length,
    checked: results.filter((r) => r.status === "checked").length,
  };
  return { activeAllergens: active, unknownOther: unknown, personalized, ingredients: results, counts };
}

export function summarize(result: AnalysisResult): AnalysisSummary {
  return {
    likely: result.counts.likely,
    check: result.counts.check,
    allergens: result.activeAllergens,
    flaggedExamples: result.ingredients
      .filter((r) => r.status === "likely")
      .slice(0, 3)
      .map((r) => r.text.slice(0, 80)),
  };
}
