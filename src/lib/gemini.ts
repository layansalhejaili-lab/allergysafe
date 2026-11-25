import "server-only";
import type { ZodType } from "zod";
import { ChatError, GEMINI_FALLBACK_MODEL, GEMINI_MODEL } from "./ai";

/**
 * Minimal Google Gemini API client (REST generateContent, v1beta), used when GEMINI_API_KEY is set.
 * It asks for a JSON reply (responseMimeType) and validates it with the same zod schemas as the
 * Claude path, so a malformed reply becomes a visible "bad_output" error, never a guessed answer.
 */
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export type GeminiTurn = { role: "user" | "model"; text: string };

type GeminiBody = {
  promptFeedback?: { blockReason?: string };
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
};

const BLOCKED = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION"]);

type GeminiOpts<T> = { system: string; turns: GeminiTurn[]; schema: ZodType<T>; maxOutputTokens: number; timeoutMs?: number; retries?: number };

/** A temporary Google-side failure (HTTP 5xx, e.g. "model overloaded"), worth one more try. */
class TransientError extends ChatError {
  constructor(what: number | "timeout") {
    super("upstream", `gemini_${what}`);
  }
}

/**
 * Calls Gemini. A malformed reply is retried `retries` more times (default 0). A temporary 5xx
 * ("model overloaded", seen live on the free tier) switches to the fallback model for the remaining
 * attempts, plus one extra attempt when a fallback exists. Rate limits (429) and other errors are not retried.
 */
export async function geminiJSON<T>(opts: GeminiOpts<T>): Promise<T> {
  let model = GEMINI_MODEL;
  let budget = opts.retries ?? 0;
  let usedFallbackBonus = false;
  for (;;) {
    try {
      return await geminiOnce(opts, model);
    } catch (e) {
      const transient = e instanceof TransientError;
      const retryable = transient || (e instanceof ChatError && e.kind === "bad_output");
      if (transient && GEMINI_FALLBACK_MODEL && model !== GEMINI_FALLBACK_MODEL) {
        model = GEMINI_FALLBACK_MODEL;
        if (!usedFallbackBonus) {
          usedFallbackBonus = true;
          budget++;
        }
      }
      if (!retryable || budget <= 0) throw e;
      budget--;
      if (transient) await new Promise((r) => setTimeout(r, 800));
    }
  }
}

async function geminiOnce<T>(opts: GeminiOpts<T>, model: string): Promise<T> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new ChatError("not_configured");
  let res: Response;
  try {
    res = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: opts.turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
        generationConfig: { responseMimeType: "application/json", maxOutputTokens: opts.maxOutputTokens },
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 30_000),
      cache: "no-store",
    });
  } catch (e) {
    const name = (e as Error)?.name;
    console.error("Gemini request failed", name);
    // A hang (seen live on a correction) is treated like an overload: retried on the fallback model.
    throw name === "TimeoutError" ? new TransientError("timeout") : new ChatError("upstream", "gemini_network");
  }
  if (res.status === 429) throw new ChatError("rate_limited");
  if (!res.ok) {
    console.error("Gemini API error", res.status);
    throw res.status >= 500 ? new TransientError(res.status) : new ChatError("upstream", `gemini_${res.status}`);
  }
  return parseGeminiResponse(await res.json().catch(() => null), opts.schema);
}

/** Logs why a reply was rejected (finish reason / failing field only, never the content). */
function reject(kind: "bad_output" | "refused", reason: string): never {
  console.error(`Gemini reply rejected (${kind}): ${reason}`);
  throw new ChatError(kind);
}

/** Pulls the JSON answer out of a generateContent response and validates it. Exported for tests. */
export function parseGeminiResponse<T>(body: unknown, schema: ZodType<T>): T {
  const b = body as GeminiBody | null;
  if (b?.promptFeedback?.blockReason) reject("refused", `blockReason=${b.promptFeedback.blockReason}`);
  const cand = b?.candidates?.[0];
  if (!cand) reject("bad_output", "no candidates");
  if (cand.finishReason && BLOCKED.has(cand.finishReason)) reject("refused", `finishReason=${cand.finishReason}`);
  const text = (cand.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    reject("bad_output", `not JSON (finishReason=${cand.finishReason ?? "none"}, ${text.length} chars)`);
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    reject("bad_output", `schema: ${issue?.path.join(".") || "(root)"} ${issue?.code ?? ""}`);
  }
  return parsed.data;
}
