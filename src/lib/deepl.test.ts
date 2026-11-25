import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { protectQuantities, restoreQuantities, deeplTranslate } = await import("./deepl");
const { translateRecipe } = await import("./translate");

/** Fake DeepL: "translates" by mapping each protected input through `fn`. */
function fakeDeepL(fn: (xml: string) => string, status = 200) {
  const calls: { url: string; init: RequestInit }[] = [];
  const mock = vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (status !== 200) return new Response("{}", { status });
    const body = JSON.parse(String(init.body)) as { text: string[] };
    return new Response(JSON.stringify({ translations: body.text.map((t) => ({ detected_source_language: "EN", text: fn(t) })) }), { status: 200 });
  });
  vi.stubGlobal("fetch", mock);
  return { mock, calls };
}

describe("quantity protection", () => {
  it("wraps numbers, fractions and ranges and restores them exactly", () => {
    const x = protectQuantities("1½ cups flour & 2-3 eggs, 0.5 tsp <salt>, ٢ بيض");
    expect(x).toBe("<n>1</n><n>½</n> cups flour &amp; <n>2</n>-<n>3</n> eggs, <n>0.5</n> tsp &lt;salt&gt;, <n>٢</n> بيض");
    expect(restoreQuantities(x)).toEqual({ text: "1½ cups flour & 2-3 eggs, 0.5 tsp <salt>, ٢ بيض", values: ["1", "½", "2", "3", "0.5", "٢"] });
  });
});

describe("deeplTranslate", () => {
  beforeEach(() => vi.stubEnv("DEEPL_API_KEY", "test-key:fx"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("uses the Free endpoint, header auth, XML tag protection and the right language codes", async () => {
    const { calls } = fakeDeepL((t) => t.replace("butter", "زبدة"));
    const out = await deeplTranslate(["225 g butter"], "en", "ar");
    expect(out).toEqual(["225 g زبدة"]);
    expect(calls[0].url).toBe("https://api-free.deepl.com/v2/translate");
    expect(calls[0].url).not.toContain("test-key");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("DeepL-Auth-Key test-key:fx");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body).toMatchObject({ text: ["<n>225</n> g butter"], source_lang: "EN", target_lang: "AR", tag_handling: "xml", ignore_tags: ["n"] });
  });

  it("rejects a translation whose quantities changed", async () => {
    fakeDeepL((t) => t.replace("<n>225</n>", "<n>250</n>"));
    await expect(deeplTranslate(["225 g butter"], "en", "ar")).rejects.toMatchObject({ kind: "bad_output", detail: "quantities_changed" });
    fakeDeepL((t) => t.replace(/<\/?n>/g, ""));
    await expect(deeplTranslate(["225 g butter"], "en", "ar")).rejects.toMatchObject({ detail: "quantities_changed" });
  });

  it("reports the free quota (456) without retrying, retries a busy 503 once", async () => {
    const q = fakeDeepL((t) => t, 456);
    await expect(deeplTranslate(["salt"], "en", "ar")).rejects.toMatchObject({ kind: "rate_limited", detail: "deepl_456" });
    expect(q.mock).toHaveBeenCalledTimes(1);
    const b = fakeDeepL((t) => t, 503);
    await expect(deeplTranslate(["salt"], "en", "ar")).rejects.toMatchObject({ kind: "upstream", detail: "deepl_503" });
    expect(b.mock).toHaveBeenCalledTimes(2);
  });

  it("splits long recipes into several requests and keeps the order", async () => {
    const { mock } = fakeDeepL((t) => `T:${t}`);
    const lines = Array.from({ length: 120 }, (_, i) => `step ${i}`);
    const out = await deeplTranslate(lines, "en", "ar");
    expect(mock).toHaveBeenCalledTimes(3);
    expect(out[119]).toBe("T:step 119");
  });
});

describe("translateRecipe (all-or-nothing)", () => {
  beforeEach(() => vi.stubEnv("DEEPL_API_KEY", "test-key:fx"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const recipe = { title: "Nutella Cake", ingredients: ["225 g Unsalted butter", "4 Eggs"], instructions: ["Bake at 180℃ for 25 minutes."] };
  const dict: Record<string, string> = { "Nutella Cake": "كعكة نوتيلا", "<n>225</n> g Unsalted butter": "<n>225</n> غ زبدة غير مملحة", "<n>4</n> Eggs": "<n>4</n> بيضات", "Bake at <n>180</n>℃ for <n>25</n> minutes.": "اخبز على <n>180</n>℃ لمدة <n>25</n> دقيقة." };

  it("returns a full translation tagged with the engine, numbers unchanged", async () => {
    fakeDeepL((t) => dict[t] ?? t);
    const out = await translateRecipe(recipe, "ar");
    expect(out).toEqual({ title: "كعكة نوتيلا", ingredients: ["225 غ زبدة غير مملحة", "4 بيضات"], instructions: ["اخبز على 180℃ لمدة 25 دقيقة."], engine: "deepl-1" });
  });

  it("fails as a whole when lines come back untranslated (never a partial translation)", async () => {
    fakeDeepL((t) => (t.startsWith("Nutella") ? dict[t] : t));
    await expect(translateRecipe(recipe, "ar")).rejects.toMatchObject({ kind: "bad_output", detail: "not_translated" });
  });

  it("says when no key is configured", async () => {
    vi.stubEnv("DEEPL_API_KEY", "");
    await expect(translateRecipe(recipe, "ar")).rejects.toMatchObject({ kind: "not_configured" });
  });
});
