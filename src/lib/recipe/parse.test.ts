import { describe, expect, it } from "vitest";
import { parseRecipeHtml, parseInstructions } from "./parse";
import { robotsAllows } from "./robots";
import { isPrivateIp, normalizeUrl } from "./url";
import { ExtractError } from "./types";

const url = new URL("https://recipes.example.org/lemon-cake");

const page = (ld: unknown, extra = "") =>
  `<html><head><meta property="og:site_name" content="Example Kitchen"><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body>${extra}</body></html>`;

describe("parseRecipeHtml", () => {
  it("reads a Recipe inside @graph with HowToSection steps and entities", () => {
    const r = parseRecipeHtml(
      page({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebPage", name: "Lemon cake page" },
          {
            "@type": ["Recipe"],
            name: "Lemon drizzle &amp; poppy seed cake",
            recipeIngredient: ["225 g butter", "4 eggs", " 225&nbsp;g self-raising flour "],
            recipeInstructions: [
              { "@type": "HowToSection", name: "Cake", itemListElement: [{ "@type": "HowToStep", text: "Heat oven to 180C." }, { "@type": "HowToStep", text: "<p>Beat butter and sugar.</p>" }] },
              { "@type": "HowToSection", name: "Drizzle", itemListElement: [{ "@type": "HowToStep", text: "Mix lemon and sugar." }] },
            ],
            recipeYield: ["8", "8 slices"],
          },
        ],
      }),
      url,
    );
    expect(r.title).toBe("Lemon drizzle & poppy seed cake");
    expect(r.ingredients).toEqual(["225 g butter", "4 eggs", "225 g self-raising flour"]);
    expect(r.instructions).toEqual(["Heat oven to 180C.", "Beat butter and sugar.", "Mix lemon and sugar."]);
    expect(r.instructionSections).toEqual({ "0": "Cake", "2": "Drizzle" });
    expect(r.siteName).toBe("Example Kitchen");
    expect(r.yield).toBe("8");
  });

  it("splits a single instruction string on new lines", () => {
    expect(parseInstructions("Mix.\nBake for 20 min.\n").steps).toEqual(["Mix.", "Bake for 20 min."]);
  });

  it("falls back to microdata", () => {
    const html = `<div itemscope itemtype="http://schema.org/Recipe"><h1 itemprop="name">Hummus</h1>
      <span itemprop="recipeIngredient">1 can chickpeas</span><span itemprop="recipeIngredient">2 tbsp tahini</span>
      <ol itemprop="recipeInstructions"><li>Blend everything.</li></ol></div>`;
    const r = parseRecipeHtml(html, url);
    expect(r.extractedWith).toBe("microdata");
    expect(r.ingredients).toEqual(["1 can chickpeas", "2 tbsp tahini"]);
    expect(r.instructions).toEqual(["Blend everything."]);
  });

  it("reads Arabic recipes laid out as headings + lists when no recipe data exists", () => {
    const html = `<html><body><h1>كيكة عادية</h1><p>مقدمة</p>
      <h3>المكوّنات</h3><ul><li>كوبان من الدقيق.</li><li>خمس بيضات.</li></ul>
      <h3>طريقة التحضير</h3><ul><li>خفق البيض مع السكر.</li></ul></body></html>`;
    const r = parseRecipeHtml(html, url);
    expect(r.extractedWith).toBe("page-headings");
    expect(r.title).toBe("كيكة عادية");
    expect(r.ingredients).toEqual(["كوبان من الدقيق.", "خمس بيضات."]);
    expect(r.instructions).toEqual(["خفق البيض مع السكر."]);
  });

  it("does not treat an article with only an ingredients list as a recipe", () => {
    const html = `<h1>History of bread</h1><h2>Ingredients</h2><ul><li>flour</li><li>water</li></ul><h2>History</h2><p>…</p>`;
    expect(() => parseRecipeHtml(html, url)).toThrowError(ExtractError);
  });

  it("reports pages without recipe data as not_recipe, never inventing one", () => {
    expect(() => parseRecipeHtml("<html><body><article>News</article></body></html>", url)).toThrowError(ExtractError);
    try {
      parseRecipeHtml(page({ "@type": "NewsArticle", headline: "x" }), url);
    } catch (e) {
      expect((e as ExtractError).code).toBe("not_recipe");
    }
  });

  it("reports recipe markup with no ingredients as incomplete", () => {
    try {
      parseRecipeHtml(page({ "@type": "Recipe", name: "Mystery" }), url);
      throw new Error("should have thrown");
    } catch (e) {
      expect((e as ExtractError).code).toBe("incomplete");
    }
  });
});

describe("normalizeUrl", () => {
  it("adds https and rejects unsafe input", () => {
    expect(normalizeUrl("example.com/recipe").toString()).toBe("https://example.com/recipe");
    for (const bad of ["", "htp:/abc", "javascript:alert(1)", "ftp://x.com/a", "http://localhost/a", "http://user:pw@x.com", "http://x.com:8080/a", "not a url"]) {
      expect(() => normalizeUrl(bad), bad).toThrowError(ExtractError);
    }
    expect(() => normalizeUrl("http://192.168.1.4/x")).toThrowError(/private_address/);
  });
  it("detects private addresses", () => {
    expect(isPrivateIp("10.0.0.1")).toBe(true);
    expect(isPrivateIp("169.254.169.254")).toBe(true);
    expect(isPrivateIp("::1")).toBe(true);
    expect(isPrivateIp("93.184.216.34")).toBe(false);
  });
});

describe("robotsAllows", () => {
  const txt = "User-agent: *\nDisallow: /search\nAllow: /search/recipes\n\nUser-agent: AllergySafe\nDisallow: /private\n";
  it("uses the specific group when present", () => {
    expect(robotsAllows(txt, "allergysafe", "/search")).toBe(true);
    expect(robotsAllows(txt, "allergysafe", "/private/x")).toBe(false);
  });
  it("uses * and longest match otherwise", () => {
    const t2 = "User-agent: *\nDisallow: /search\nAllow: /search/recipes\n";
    expect(robotsAllows(t2, "allergysafe", "/search?q=x")).toBe(false);
    expect(robotsAllows(t2, "allergysafe", "/search/recipes/1")).toBe(true);
    expect(robotsAllows(t2, "allergysafe", "/recipes/cake")).toBe(true);
  });
});
