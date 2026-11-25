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
