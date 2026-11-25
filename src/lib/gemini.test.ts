import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));

const { parseGeminiResponse, geminiJSON } = await import("./gemini");
const { aiProvider, ChatError } = await import("./ai");
const { friendlyModel } = await import("./i18n/chatStrings");

const Schema = z.object({ parts: z.array(z.object({ label: z.string(), text: z.string() })).min(1) });
const reply = (text: string, extra: Record<string, unknown> = {}) => ({
  candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text }] }, ...extra }],
});
const kind = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof ChatError ? e.kind : "other";
  }
  return "none";
};

describe("parseGeminiResponse", () => {
  it("reads and validates the JSON answer", () => {
    expect(parseGeminiResponse(reply('{"parts":[{"label":"from_recipe","text":"Ingredient 2 is butter."}]}'), Schema).parts[0].text).toBe("Ingredient 2 is butter.");
  });
  it("accepts a fenced JSON block and skips thought parts", () => {
    const body = { candidates: [{ finishReason: "STOP", content: { parts: [{ text: "thinking…", thought: true }, { text: '```json\n{"parts":[{"label":"not_sure","text":"x"}]}\n```' }] } }] };
    expect(parseGeminiResponse(body, Schema).parts[0].label).toBe("not_sure");
  });
  it("reports malformed or wrong-shape replies instead of guessing", () => {
    expect(kind(() => parseGeminiResponse(reply("Butter is in it."), Schema))).toBe("bad_output");
    expect(kind(() => parseGeminiResponse(reply('{"parts":[]}'), Schema))).toBe("bad_output");
    expect(kind(() => parseGeminiResponse({}, Schema))).toBe("bad_output");
    expect(kind(() => parseGeminiResponse(null, Schema))).toBe("bad_output");
  });
  it("treats blocked prompts and safety stops as refusals", () => {
    expect(kind(() => parseGeminiResponse({ promptFeedback: { blockReason: "SAFETY" } }, Schema))).toBe("refused");
    expect(kind(() => parseGeminiResponse(reply("", { finishReason: "SAFETY" }), Schema))).toBe("refused");
  });
});

describe("geminiJSON request", () => {
  beforeEach(() => vi.stubEnv("GEMINI_API_KEY", "test-key"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends the key in a header (not the URL), the system prompt and user/model turns", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(reply('{"parts":[{"label":"suggestion","text":"ok"}]}')), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const out = await geminiJSON({ system: "SYS", turns: [{ role: "user", text: "Q1" }, { role: "model", text: "A1" }, { role: "user", text: "Q2" }], schema: Schema, maxOutputTokens: 100 });
    expect(out.parts[0].text).toBe("ok");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
    const body = JSON.parse(String(init.body));
    expect(body.systemInstruction.parts[0].text).toBe("SYS");
    expect(body.contents.map((c: { role: string }) => c.role)).toEqual(["user", "model", "user"]);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });

  it("maps 429 to rate_limited and other errors to upstream", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 429 })));
    await expect(geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10 })).rejects.toMatchObject({ kind: "rate_limited" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 400 })));
    await expect(geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10 })).rejects.toMatchObject({ kind: "upstream" });
  });

  it("refuses to call without a key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10 })).rejects.toMatchObject({ kind: "not_configured" });
  });
});

describe("provider choice", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("prefers Claude, falls back to Gemini, and honours AI_PROVIDER", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("AI_PROVIDER", "");
    expect(aiProvider()).toBeNull();
    vi.stubEnv("GEMINI_API_KEY", "g");
    expect(aiProvider()).toBe("gemini");
    vi.stubEnv("ANTHROPIC_API_KEY", "c");
    expect(aiProvider()).toBe("claude");
    vi.stubEnv("AI_PROVIDER", "gemini");
    expect(aiProvider()).toBe("gemini");
    vi.stubEnv("GEMINI_API_KEY", "");
    expect(aiProvider()).toBeNull();
  });
  it("shows readable model names", () => {
    expect(friendlyModel("gemini-3.5-flash-lite")).toBe("Gemini 3.5 Flash-Lite");
    expect(friendlyModel("gemini-3.8-flash")).toBe("Gemini 3.8 Flash");
    expect(friendlyModel("claude-haiku-5-5")).toBe("Claude Haiku 5.5");
  });
});

describe("Gemini chat answer leniency (live bad_output fix)", async () => {
  const { GeminiAnswerSchema, normalizeLabel, assistantTextToJson } = await import("./chat");
  it("maps label variants; unknown labels become the cautious 'not_sure'", () => {
    expect(normalizeLabel("From the recipe")).toBe("from_recipe");
    expect(normalizeLabel("from-recipe")).toBe("from_recipe");
    expect(normalizeLabel("Suggestion · unverified")).toBe("suggestion");
    expect(normalizeLabel("not-sure")).toBe("not_sure");
    expect(normalizeLabel("correction")).toBe("not_sure");
  });
  it("drops empty parts, trims to 4, coerces number strings; still rejects no usable parts", () => {
    const ok = GeminiAnswerSchema.parse({
      parts: [{ label: "from_recipe", text: " " }, { label: "correction", text: "a" }, { label: "suggestion", text: "b" }, { label: "x", text: "c" }, { label: "x", text: "d" }, { label: "x", text: "e" }],
      ingredient_numbers: ["2", 5, "x"],
    });
    expect(ok.parts.map((p) => p.text)).toEqual(["a", "b", "c", "d"]);
    expect(ok.ingredient_numbers).toEqual([2, 5]);
    expect(GeminiAnswerSchema.safeParse({ parts: [{ label: "from_recipe", text: "" }] }).success).toBe(false);
    expect(GeminiAnswerSchema.safeParse({ answer: "hi" }).success).toBe(false);
  });
  it("sends earlier answers back in Gemini's own JSON shape", () => {
    expect(JSON.parse(assistantTextToJson("[from_recipe] Ingredient 1 is butter.\n[not_sure] Label?"))).toEqual({
      parts: [{ label: "from_recipe", text: "Ingredient 1 is butter." }, { label: "not_sure", text: "Label?" }],
      ingredient_numbers: [],
    });
  });
});

describe("geminiJSON retry", () => {
  beforeEach(() => vi.stubEnv("GEMINI_API_KEY", "test-key"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("retries a malformed reply once, then succeeds", async () => {
    const bodies = [reply("not json"), reply('{"parts":[{"label":"from_recipe","text":"ok"}]}')];
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(bodies.shift()), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const out = await geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10, retries: 1 });
    expect(out.parts[0].text).toBe("ok");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("does not retry rate limits", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10, retries: 1 })).rejects.toMatchObject({ kind: "rate_limited" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("translation language check (live copy-back bug)", async () => {
  const { looksTranslated } = await import("./translate");
  const src = { title: "Nutella Cake", ingredients: ["225 g Unsalted butter", "4 Eggs", "150 g"], instructions: ["Pre-heat the oven to 180℃."] };
  it("rejects English copied back as an 'Arabic' translation", () => {
    expect(looksTranslated(src, { title: "كعكة نوتيلا", ingredients: src.ingredients, instructions: src.instructions }, "ar")).toBe(false);
  });
  it("accepts a real Arabic translation (numbers and brand names kept)", () => {
    expect(looksTranslated(src, { title: "كعكة نوتيلا", ingredients: ["225 غ زبدة غير مملحة", "4 بيضات", "150 g"], instructions: ["سخّن الفرن إلى 180℃."] }, "ar")).toBe(true);
  });
  it("checks the reverse direction and the line counts", () => {
    const arSrc = { title: "كيك الشاي", ingredients: ["كوب دقيق", "بيضتان"], instructions: ["اخلطي المكونات."] };
    expect(looksTranslated(arSrc, { title: "Tea cake", ingredients: ["1 cup flour", "2 eggs"], instructions: ["Mix the ingredients."] }, "en")).toBe(true);
    expect(looksTranslated(arSrc, { title: "Tea cake", ingredients: arSrc.ingredients, instructions: arSrc.instructions }, "en")).toBe(false);
    expect(looksTranslated(arSrc, { title: "Tea cake", ingredients: ["1 cup flour"], instructions: ["Mix."] }, "en")).toBe(false);
  });
});

describe("geminiJSON transient errors", () => {
  beforeEach(() => vi.stubEnv("GEMINI_API_KEY", "test-key"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("retries a 503 once, but not a 400", async () => {
    const statuses = [503, 200];
    const ok = reply('{"parts":[{"label":"from_recipe","text":"ok"}]}');
    const fetchMock = vi.fn(async () => {
      const st = statuses.shift()!;
      return new Response(JSON.stringify(st === 200 ? ok : {}), { status: st });
    });
    vi.stubGlobal("fetch", fetchMock);
    expect((await geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10, retries: 1 })).parts[0].text).toBe("ok");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const bad = vi.fn(async () => new Response("{}", { status: 400 }));
    vi.stubGlobal("fetch", bad);
    await expect(geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10, retries: 1 })).rejects.toMatchObject({ kind: "upstream" });
    expect(bad).toHaveBeenCalledTimes(1);
  });
});

describe("Gemini fallback model on overload (live gemini_503)", () => {
  beforeEach(() => vi.stubEnv("GEMINI_API_KEY", "test-key"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("switches to gemini-3.8-flash after a 503 and reports both models to users", async () => {
    const urls: string[] = [];
    const fetchMock = vi.fn(async (url: string) => {
      urls.push(url);
      return urls.length === 1
        ? new Response("{}", { status: 503 })
        : new Response(JSON.stringify(reply('{"parts":[{"label":"from_recipe","text":"ok"}]}')), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const out = await geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10, retries: 0 });
    expect(out.parts[0].text).toBe("ok");
    expect(urls[0]).toContain("/gemini-3.5-flash-lite:generateContent");
    expect(urls[1]).toContain("/gemini-3.8-flash:generateContent");
    expect(friendlyModel("gemini-3.5-flash-lite+gemini-3.8-flash")).toBe("Gemini 3.5 Flash-Lite / Gemini 3.8 Flash");
  });
  it("gives up after the fallback is also overloaded", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10, retries: 1 })).rejects.toMatchObject({ kind: "upstream", detail: "gemini_503" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("Gemini timeout handling", () => {
  beforeEach(() => vi.stubEnv("GEMINI_API_KEY", "test-key"));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("retries a timed-out request on the fallback model", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      urls.push(url);
      if (urls.length === 1) throw Object.assign(new Error("timed out"), { name: "TimeoutError" });
      return new Response(JSON.stringify(reply('{"parts":[{"label":"not_sure","text":"ok"}]}')), { status: 200 });
    }));
    const out = await geminiJSON({ system: "", turns: [{ role: "user", text: "q" }], schema: Schema, maxOutputTokens: 10, retries: 0 });
    expect(out.parts[0].text).toBe("ok");
    expect(urls[1]).toContain("gemini-3.8-flash");
  });
});
