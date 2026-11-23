import { describe, expect, it } from "vitest";
import { analyzeIngredients, matchLine, parseOther, type ProfileInput } from "./analyze";
import { buildModifiedRecipe, replaceTerms } from "./modify";

const recipe = [
  "115 g unsalted butter, softened",
  "2 large eggs",
  "250 g plain flour",
  "100 g chocolate chips",
  "1 tsp baking soda",
  "3 ripe bananas",
  "50 g chopped hazelnuts",
];

const profile = (allergies: string[], other = "", extra: Partial<ProfileInput> = {}): ProfileInput => ({
  allergies,
  other,
  personalize: true,
  rejectedSwaps: [],
  ...extra,
});

describe("matchLine", () => {
  it("flags dairy butter but not peanut butter or cocoa butter", () => {
    expect(matchLine("115 g unsalted butter", "dairy")?.level).toBe("likely");
    expect(matchLine("2 tbsp smooth peanut butter", "dairy")).toBeNull();
    expect(matchLine("30 g cocoa butter", "dairy")).toBeNull();
    expect(matchLine("1 can coconut milk", "dairy")).toBeNull();
  });

  it("does not treat eggplant or nutmeg as eggs or nuts", () => {
    expect(matchLine("1 large eggplant", "eggs")).toBeNull();
    expect(matchLine("pinch of nutmeg", "tree_nuts")).toBeNull();
  });

  it("does not flag gluten-free flours as gluten", () => {
    expect(matchLine("200 g almond flour", "gluten")).toBeNull();
    expect(matchLine("2 tbsp cornflour", "gluten")).toBeNull();
    expect(matchLine("200 g plain flour", "gluten")?.level).toBe("likely");
  });

  it("marks unbranded chocolate as a label check, not a definite match", () => {
    const f = matchLine("100 g dark chocolate", "dairy");
    expect(f?.level).toBe("check");
  });

  it("downgrades lines that say free-from to a label check", () => {
    const f = matchLine("115 g dairy-free butter", "dairy");
    expect(f?.level).toBe("check");
    expect(f?.saysFreeFrom).toBe(true);
  });

  it("handles plurals and accents", () => {
    expect(matchLine("Crème fraîche", "dairy")?.level).toBe("likely");
    expect(matchLine("3 egg yolks", "eggs")?.level).toBe("likely");
  });

  it("prefers the most specific phrase across rules", () => {
    expect(matchLine("2 oz. cream cheese", "dairy")?.triggerKey).toBe("cheese");
  });

  it("finds hazelnut inside Nutella", () => {
    expect(matchLine("200 g Nutella", "hazelnut")?.triggerKey).toBe("hazelnut_spread");
  });
});

describe("parseOther", () => {
  it("maps known names and keeps unknown ones", () => {
    const r = parseOther("Peanuts, sesame and kiwi");
    expect(r.mapped.sort()).toEqual(["peanut", "sesame"]);
    expect(r.unknown).toEqual(["kiwi"]);
  });
  it("understands Arabic names", () => {
    expect(parseOther("سمسم، صويا").mapped.sort()).toEqual(["sesame", "soy"]);
  });
});

describe("adaptive output depends on the profile", () => {
  it("Dairy profile vs Gluten profile on the same recipe give different flags", () => {
    const dairy = analyzeIngredients(recipe, profile(["dairy"]), []);
    const gluten = analyzeIngredients(recipe, profile(["gluten"]), []);
    expect(dairy.ingredients[0].status).toBe("likely");
    expect(dairy.ingredients[2].status).toBe("none");
    expect(gluten.ingredients[0].status).toBe("none");
    expect(gluten.ingredients[2].status).toBe("likely");
    expect(dairy.counts).not.toEqual(gluten.counts);
  });

  it("orders a saved preference first and marks it", () => {
    const r = analyzeIngredients(recipe, profile(["dairy"]), [
      { triggerKey: "butter", swapId: "neutral_oil", customText: null, enabled: true },
    ]);
    expect(r.ingredients[0].swaps[0].swap.id).toBe("neutral_oil");
    expect(r.ingredients[0].swaps[0].source).toBe("saved");
  });

  it("ignores saved preferences when personalisation is off", () => {
    const r = analyzeIngredients(recipe, profile(["dairy"], "", { personalize: false }), [
      { triggerKey: "butter", swapId: "neutral_oil", customText: null, enabled: true },
    ]);
    expect(r.ingredients[0].swaps[0].swap.id).toBe("plant_block");
  });

  it("removes rejected swaps", () => {
    const r = analyzeIngredients(recipe, profile(["dairy"], "", { rejectedSwaps: ["plant_block"] }), []);
    expect(r.ingredients[0].swaps.map((s) => s.swap.id)).not.toContain("plant_block");
  });

  it("never suggests a swap that contains another of the user's allergies", () => {
    const r = analyzeIngredients(["200 g Nutella"], profile(["hazelnut"], "peanut"), []);
    expect(r.ingredients[0].swaps.map((s) => s.swap.id)).not.toContain("peanut_butter");
    const r2 = analyzeIngredients(["200 g Nutella"], profile(["hazelnut"]), []);
    expect(r2.ingredients[0].swaps.map((s) => s.swap.id)).toContain("peanut_butter");
  });

  it("warns when a swap often contains one of the user's allergies", () => {
    const r = analyzeIngredients(["100 g butter"], profile(["dairy"], "soy"), []);
    const plant = r.ingredients[0].swaps.find((s) => s.swap.id === "plant_block");
    expect(plant?.oftenWarning).toContain("soy");
  });

  it("reports unknown 'Other' allergies instead of pretending to check them", () => {
    const r = analyzeIngredients(recipe, profile([], "kiwi"), []);
    expect(r.unknownOther).toEqual(["kiwi"]);
    expect(r.counts.likely).toBe(0);
  });

  it("applies user corrections: manual flags and checked labels", () => {
    const r = analyzeIngredients(recipe, profile(["dairy"]), [], {
      manualFlags: [{ index: 5, allergen: "dairy" }],
      checked: [3],
    });
    expect(r.ingredients[5].status).toBe("likely");
    expect(r.ingredients[3].status).toBe("checked");
  });
});

describe("modified recipe", () => {
  it("replaces matched words in steps and keeps the original text", () => {
    const a = analyzeIngredients(recipe, profile(["dairy", "eggs"]), []);
    const m = buildModifiedRecipe(["Beat the butter and sugar, then add the eggs one at a time."], a, "en");
    expect(m.steps[0].changed).toBe(true);
    const froms = m.steps[0].segments.filter((s) => "from" in s).map((s) => ("from" in s ? s.from : ""));
    expect(froms).toEqual(["butter", "eggs"]);
    expect(m.ingredients[0].original).toBe(recipe[0]);
  });

  it("replaceTerms leaves text without matches untouched", () => {
    expect(replaceTerms("Preheat the oven.", new Map([["butter", "oil"]]))).toEqual([{ text: "Preheat the oven." }]);
  });
});

describe("Arabic recipes", () => {
  const ar = (allergies: string[], other = "") => ({ allergies, other, personalize: true, rejectedSwaps: [] });

  it("flags Arabic ingredient lines with attached prefixes and spelling variants", () => {
    expect(matchLine("٢٠٠ غرام زبدة طرية", "dairy")?.level).toBe("likely");
    expect(matchLine("كوب من الحليب", "dairy")?.level).toBe("likely");
    expect(matchLine("والجبنة البيضاء", "dairy")?.level).toBe("likely");
    expect(matchLine("٣ بيضات", "eggs")?.level).toBe("likely");
    expect(matchLine("بيضة كبيرة", "eggs")?.level).toBe("likely");
    expect(matchLine("كوبان من الطحين", "gluten")?.level).toBe("likely");
    expect(matchLine("٢ كوب دقيق", "gluten")?.level).toBe("likely");
    expect(matchLine("نصف كوب بندق محمص", "hazelnut")?.level).toBe("likely");
    expect(matchLine("ملعقتان طحينة", "sesame")?.level).toBe("likely");
    expect(matchLine("ملعقة نوتيلا", "hazelnut")?.triggerKey).toBe("hazelnut_spread");
  });

  it("handles diacritics and hamza/taa-marbuta forms", () => {
    expect(matchLine("زُبْدَة", "dairy")?.level).toBe("likely");
    expect(matchLine("زبده", "dairy")?.level).toBe("likely");
  });

  it("does not over-match Arabic look-alikes", () => {
    expect(matchLine("شوكولاتة بيضاء", "eggs")).toBeNull(); // white, not eggs
    expect(matchLine("حليب جوز الهند", "dairy")).toBeNull(); // coconut milk
    expect(matchLine("جوز الهند المبشور", "tree_nuts")).toBeNull(); // coconut
    expect(matchLine("رشة جوزة الطيب", "tree_nuts")).toBeNull(); // nutmeg
    expect(matchLine("زبدة الفول السوداني", "dairy")).toBeNull();
    expect(matchLine("دقيق الذرة", "gluten")).toBeNull(); // cornflour
  });

  it("treats 'peanut' Arabic phrases as peanut, not tree nut", () => {
    expect(matchLine("فستق سوداني", "peanut")?.level).toBe("likely");
    expect(matchLine("فستق سوداني", "tree_nuts")).toBeNull();
  });

  it("marks Arabic chocolate and 'vegan' lines as label checks", () => {
    expect(matchLine("قطع شوكولاتة", "dairy")?.level).toBe("check");
    expect(matchLine("زبدة نباتية", "dairy")?.level).toBe("check");
  });

  it("analyses a whole Arabic recipe and proposes swaps", () => {
    const r = analyzeIngredients(["٢ كوب طحين", "١٠٠ غرام زبدة", "٢ بيضة", "رشة ملح"], ar(["gluten", "dairy", "eggs"]), []);
    expect(r.ingredients.map((i) => i.status)).toEqual(["likely", "likely", "likely", "none"]);
    expect(r.ingredients[1].swaps[0].swap.id).toBe("plant_block");
  });

  it("rewrites Arabic steps", () => {
    const a = analyzeIngredients(["١٠٠ غرام زبدة"], ar(["dairy"]), []);
    const m = buildModifiedRecipe(["اخفقي الزبدة مع السكر"], a, "ar");
    expect(m.steps[0].changed).toBe(true);
  });

  it("parses Arabic 'Other' entries with و and ال", () => {
    expect(parseOther("السمسم وصويا").mapped.sort()).toEqual(["sesame", "soy"]);
  });
});
