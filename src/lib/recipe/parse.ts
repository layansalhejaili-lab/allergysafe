import * as cheerio from "cheerio";
import { normalize } from "../allergens/analyze";
import { ExtractError, type Recipe } from "./types";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };

const isObj = (v: Json | undefined): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

/** Decodes HTML entities, strips tags and collapses whitespace. */
export function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  let s = value;
  if (/[<&]/.test(s)) s = cheerio.load(`<div>${s}</div>`)("div").text();
  return s.replace(/ /g, " ").replace(/\s+/g, " ").trim();
}

function typeIncludes(node: Obj, type: string): boolean {
  const t = node["@type"];
  if (typeof t === "string") return t.toLowerCase() === type.toLowerCase() || t.toLowerCase().endsWith(`/${type.toLowerCase()}`);
  if (Array.isArray(t)) return t.some((x) => typeof x === "string" && x.toLowerCase() === type.toLowerCase());
  return false;
}

/** Walks any JSON-LD shape (arrays, @graph, nested mainEntity) and returns Recipe nodes. */
export function findRecipeNodes(data: Json, depth = 0, out: Obj[] = []): Obj[] {
  if (depth > 8 || data == null) return out;
  if (Array.isArray(data)) {
    for (const d of data) findRecipeNodes(d, depth + 1, out);
    return out;
  }
  if (!isObj(data)) return out;
  if (typeIncludes(data, "Recipe")) out.push(data);
  for (const key of ["@graph", "mainEntity", "mainEntityOfPage", "itemListElement", "item", "hasPart"]) {
    if (data[key] !== undefined) findRecipeNodes(data[key], depth + 1, out);
  }
  return out;
}

function asList(v: Json | undefined): Json[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function textOf(v: Json | undefined): string {
  if (typeof v === "string") return cleanText(v);
  if (typeof v === "number") return String(v);
  if (isObj(v)) return cleanText((v.text ?? v.name ?? v["@value"] ?? "") as string);
  return "";
}

/** recipeInstructions may be a string, a list of strings, HowToStep or HowToSection objects. */
export function parseInstructions(v: Json | undefined): { steps: string[]; sections: Record<string, string> } {
  const steps: string[] = [];
  const sections: Record<string, string> = {};
  const visit = (node: Json, depth: number) => {
    if (depth > 6 || node == null) return;
    if (typeof node === "string") {
      const text = cleanText(node);
      if (!text) return;
      // A single block of text: split on line breaks or numbered steps when present.
      const parts = node.includes("\n")
        ? node.split(/\n+/).map(cleanText).filter(Boolean)
        : text.split(/\s(?=\d{1,2}[.)]\s)/).map((p) => p.trim()).filter(Boolean);
      steps.push(...(parts.length ? parts : [text]));
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((n) => visit(n, depth + 1));
      return;
    }
    if (isObj(node)) {
      if (typeIncludes(node, "HowToSection") || (node.itemListElement && !node.text)) {
        const name = cleanText(node.name as string);
        if (name) sections[String(steps.length)] = name;
        visit(node.itemListElement ?? [], depth + 1);
        return;
      }
      const t = textOf(node);
      if (t) steps.push(t);
    }
  };
  visit(v ?? null, 0);
  return { steps: steps.filter((s) => s.length > 1), sections };
}

function firstString(v: Json | undefined): string | null {
  for (const item of asList(v)) {
    if (typeof item === "string" && item.trim()) return cleanText(item);
    if (typeof item === "number") return String(item);
    if (isObj(item)) {
      const s = item.url ?? item.name ?? item["@id"];
      if (typeof s === "string" && s.trim()) return cleanText(s);
    }
  }
  return null;
}

function siteNameFrom($: cheerio.CheerioAPI, url: URL): string {
  const og = $('meta[property="og:site_name"]').attr("content");
  return cleanText(og) || url.hostname.replace(/^www\./, "");
}

export function recipeFromJsonLd(node: Obj, url: URL, siteName: string): Omit<Recipe, "extractedAt"> {
  const ingredients = asList(node.recipeIngredient ?? node.ingredients)
    .map((i) => (typeof i === "string" ? cleanText(i) : textOf(i)))
    .filter((i) => i.length > 0)
    .slice(0, 120);
  const { steps, sections } = parseInstructions(node.recipeInstructions);
  return {
    title: cleanText(node.name as string) || cleanText(node.headline as string),
    ingredients,
    instructions: steps.slice(0, 120),
    instructionSections: Object.keys(sections).length ? sections : undefined,
    yield: firstString(node.recipeYield),
    totalTime: firstString(node.totalTime) ?? firstString(node.cookTime),
    image: safeHttpUrl(firstString(node.image), url),
    author: firstString(node.author),
    siteName,
    sourceUrl: url.toString(),
    extractedWith: "json-ld",
  };
}

function safeHttpUrl(value: string | null, base: URL): string | null {
  if (!value) return null;
  try {
    const u = new URL(value, base);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function parseJsonLdBlocks($: cheerio.CheerioAPI): Json[] {
  const blocks: Json[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text().trim();
    if (!raw) return;
    for (const candidate of [raw, raw.replace(/[\u0000-\u001f]+/g, " "), raw.replace(/;\s*$/, "")]) {
      try {
        blocks.push(JSON.parse(candidate) as Json);
        return;
      } catch {
        /* try next cleanup */
      }
    }
  });
  return blocks;
}

function recipeFromMicrodata($: cheerio.CheerioAPI, url: URL, siteName: string): Omit<Recipe, "extractedAt"> | null {
  const scope = $('[itemtype*="schema.org/Recipe" i]').first();
  if (!scope.length) return null;
  const prop = (name: string) => scope.find(`[itemprop="${name}"]`);
  const ingredients = prop("recipeIngredient").add(prop("ingredients")).map((_, el) => cleanText($(el).text())).get().filter(Boolean);
  const steps = prop("recipeInstructions")
    .map((_, el) => {
      const items = $(el).find("li");
      return items.length ? items.map((__, li) => cleanText($(li).text())).get() : [cleanText($(el).text())];
    })
    .get()
    .flat()
    .filter(Boolean);
  const title = cleanText(prop("name").first().attr("content") ?? prop("name").first().text());
  return {
    title,
    ingredients,
    instructions: steps,
    yield: cleanText(prop("recipeYield").first().attr("content") ?? prop("recipeYield").first().text()) || null,
    totalTime: prop("totalTime").first().attr("content") ?? null,
    image: safeHttpUrl(prop("image").first().attr("src") ?? prop("image").first().attr("content") ?? null, url),
    author: cleanText(prop("author").first().text()) || null,
    siteName,
    sourceUrl: url.toString(),
    extractedWith: "microdata",
  };
}

const ING_HEADINGS = ["ingredients", "ingredient list", "you will need", "المكونات", "مكونات", "المقادير", "مقادير", "المكونات المطلوبة"];
const STEP_HEADINGS = ["instructions", "method", "directions", "preparation", "steps", "how to make it", "طريقه التحضير", "طريقه العمل", "طريقه التحضير والطهي", "خطوات التحضير", "التحضير", "الطريقه", "طريقه الاعداد"];

function headingMatches(text: string, list: string[]): boolean {
  const t = normalize(text).replace(/[:：.\-–]+$/, "").replace(/^[\d\u0660-\u0669.\s]+/, "").trim();
  return t.length < 40 && list.some((h) => t === normalize(h));
}

/** First list (ul/ol) that follows a heading, stopping at the next heading. */
function listAfter($: cheerio.CheerioAPI, el: cheerio.Cheerio<any>): string[] {
  let node = el.next();
  for (let i = 0; i < 8 && node.length; i++, node = node.next()) {
    if (/^h[1-6]$/i.test(node.prop("tagName") ?? "")) return [];
    const list = node.is("ul,ol") ? node : node.find("ul,ol").first();
    if (list.length) {
      return list.children("li").map((_, li) => cleanText($(li).text())).get().filter((x) => x.length > 1).slice(0, 120);
    }
  }
  return [];
}

/**
 * Fallback for sites without standard recipe data (common on Arabic recipe sites):
 * an "Ingredients" heading followed by a list AND a "Method" heading followed by a list.
 * Requiring both keeps ordinary articles from being treated as recipes.
 */
function recipeFromHeadings($: cheerio.CheerioAPI, url: URL, siteName: string): Omit<Recipe, "extractedAt"> | null {
  const headings = $("h2,h3,h4,h5,p > strong:only-child, p > b:only-child").toArray();
  let ingredients: string[] = [];
  let steps: string[] = [];
  for (const h of headings) {
    const el = $(h).is("strong,b") ? $(h).parent() : $(h);
    const text = $(h).text();
    if (!ingredients.length && headingMatches(text, ING_HEADINGS)) ingredients = listAfter($, el);
    else if (ingredients.length && !steps.length && headingMatches(text, STEP_HEADINGS)) steps = listAfter($, el);
    if (ingredients.length && steps.length) break;
  }
  if (ingredients.length < 2 || steps.length < 1) return null;
  const title = cleanText($("h1").first().text()) || cleanText($('meta[property="og:title"]').attr("content"));
  return {
    title,
    ingredients,
    instructions: steps,
    yield: null,
    totalTime: null,
    image: safeHttpUrl($('meta[property="og:image"]').attr("content") ?? null, url),
    author: null,
    siteName,
    sourceUrl: url.toString(),
    extractedWith: "page-headings",
  };
}

/**
 * Parses a downloaded HTML page into a Recipe. Throws ExtractError("not_recipe") when the
 * page has no recipe markup, and ExtractError("incomplete") when markup exists but has no
 * title or no ingredients. Never fills in missing data.
 */
export function parseRecipeHtml(html: string, url: URL): Omit<Recipe, "extractedAt"> {
  const $ = cheerio.load(html);
  const siteName = siteNameFrom($, url);
  const nodes = parseJsonLdBlocks($).flatMap((b) => findRecipeNodes(b));
  const fromLd = nodes
    .map((n) => recipeFromJsonLd(n, url, siteName))
    .sort((a, b) => b.ingredients.length - a.ingredients.length)[0];
  const micro = recipeFromMicrodata($, url, siteName);
  const standard = fromLd && fromLd.ingredients.length ? fromLd : micro && micro.ingredients.length ? micro : null;
  const candidate = standard ?? recipeFromHeadings($, url, siteName) ?? micro ?? fromLd;
  if (!candidate) throw new ExtractError("not_recipe");
  if (!candidate.title) {
    const ogTitle = cleanText($('meta[property="og:title"]').attr("content"));
    candidate.title = ogTitle;
  }
  if (!candidate.title || candidate.ingredients.length === 0) throw new ExtractError("incomplete");
  return candidate;
}
