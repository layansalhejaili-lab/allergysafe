import type { AnalysisResult } from "./analyze";
import { termPattern } from "./analyze";
import type { Localized } from "./data";

/**
 * Builds the proposed modified recipe (S4) from the extracted recipe and the analysis.
 * It never invents ingredients or steps: it only marks replacements next to the
 * original text, and it keeps original quantities as published.
 */

export type Segment = { text: string } | { from: string; to: string };

export interface ModifiedIngredient {
  index: number;
  original: string;
  proposed: string | null;
  proposedNote: Localized | null;
  isCustom: boolean;
  status: AnalysisResult["ingredients"][number]["status"];
  unresolved: boolean;
}

export interface ModifiedStep {
  index: number;
  original: string;
  segments: Segment[];
  changed: boolean;
}

export interface ModifiedRecipe {
  ingredients: ModifiedIngredient[];
  steps: ModifiedStep[];
  changeCount: number;
  unresolvedCount: number;
  checkCount: number;
}

export function buildModifiedRecipe(
  instructions: string[],
  analysis: AnalysisResult,
  locale: "en" | "ar",
): ModifiedRecipe {
  const replacements: { term: string; to: string }[] = [];

  const ingredients: ModifiedIngredient[] = analysis.ingredients.map((ing) => {
    let proposed: string | null = null;
    let proposedNote: Localized | null = null;
    let isCustom = false;
    if (ing.chosen?.kind === "swap") {
      proposed = ing.chosen.swap.text[locale];
      proposedNote = ing.chosen.swap.note;
    } else if (ing.chosen?.kind === "custom") {
      proposed = ing.chosen.text;
      isCustom = true;
    }
    if (proposed) {
      for (const f of ing.flags) {
        if (f.level === "check" || !f.term) continue;
        for (const term of f.stepTerms?.length ? f.stepTerms : [f.term]) replacements.push({ term, to: proposed });
      }
    }
    return {
      index: ing.index,
      original: ing.text,
      proposed,
      proposedNote,
      isCustom,
      status: ing.status,
      unresolved: ing.status === "likely" && !proposed,
    };
  });

  // Longest terms first so "egg whites" wins over "egg".
  const uniq = new Map<string, string>();
  for (const r of replacements.sort((a, b) => b.term.length - a.term.length)) {
    if (!uniq.has(r.term)) uniq.set(r.term, r.to);
  }

  const steps: ModifiedStep[] = instructions.map((original, index) => {
    const segments = replaceTerms(original, uniq);
    return { index, original, segments, changed: segments.some((s) => "from" in s) };
  });

  return {
    ingredients,
    steps,
    changeCount: ingredients.filter((i) => i.proposed).length,
    unresolvedCount: ingredients.filter((i) => i.unresolved).length,
    checkCount: ingredients.filter((i) => i.status === "check").length,
  };
}

/**
 * Finds whole-word occurrences of each term in the original text and splits it into
 * plain and replaced segments. Matching runs on a normalized copy of the text whose
 * length equals the original (diacritics are mapped one-to-one), so indices line up.
 */
export function replaceTerms(original: string, terms: Map<string, string>): Segment[] {
  if (terms.size === 0) return [{ text: original }];
  const lower = foldSameLength(original);
  const hits: { start: number; end: number; to: string }[] = [];
  for (const [term, to] of terms) {
    const re = new RegExp(termPattern(term), "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(lower))) {
      const start = m.index;
      const end = start + m[0].length;
      if (!hits.some((h) => start < h.end && end > h.start)) hits.push({ start, end, to });
    }
  }
  hits.sort((a, b) => a.start - b.start);
  const out: Segment[] = [];
  let pos = 0;
  for (const h of hits) {
    if (h.start > pos) out.push({ text: original.slice(pos, h.start) });
    out.push({ from: original.slice(h.start, h.end), to: h.to });
    pos = h.end;
  }
  if (pos < original.length) out.push({ text: original.slice(pos) });
  return out;
}

function foldSameLength(s: string): string {
  let out = "";
  for (const ch of s) {
    const base = ch.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
    // Keep a one-to-one length mapping; fall back to the lowercased char.
    out += base.length === ch.length ? base : ch.toLowerCase().length === ch.length ? ch.toLowerCase() : ch;
  }
  // Same-length Arabic folding only (letter variants are one code unit each); diacritics stay,
  // because removing them would shift indices.
  return out
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0649/g, "\u064a")
    .replace(/\u0624/g, "\u0648")
    .replace(/\u0626/g, "\u064a")
    .replace(/[‘’`´]/g, "'");
}
