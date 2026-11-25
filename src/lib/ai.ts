import "server-only";

/**
 * Which real AI service answers the conversational layer (chat only; recipe text is never machine-translated).
 * - "claude": Anthropic Claude API (ANTHROPIC_API_KEY), pay-as-you-go.
 * - "gemini": Google Gemini API (GEMINI_API_KEY), usable on Google's free tier.
 * AI_PROVIDER=claude|gemini forces one; by default Claude is used when its key exists, else Gemini.
 * Keys are read only on the server and never sent to the browser.
 */
export type AiProvider = "claude" | "gemini";

export const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-5-5";
/** Stable Flash-Lite model with a free tier (Gemini API pricing page, checked 25 Nov 2026). */
export const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
/**
 * Used when the main model answers 503 (overloaded), seen live on 25 Nov 2026. Also free and "Stable"
 * on the same pages. Set GEMINI_FALLBACK_MODEL=none to turn the fallback off.
 */
const fallbackEnv = process.env.GEMINI_FALLBACK_MODEL?.trim();
export const GEMINI_FALLBACK_MODEL = fallbackEnv === "none" ? null : fallbackEnv || "gemini-3.8-flash";

export function aiProvider(): AiProvider | null {
  const claude = !!process.env.ANTHROPIC_API_KEY?.trim();
  const gemini = !!process.env.GEMINI_API_KEY?.trim();
  const forced = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (forced === "gemini") return gemini ? "gemini" : null;
  if (forced === "claude") return claude ? "claude" : null;
  if (claude) return "claude";
  return gemini ? "gemini" : null;
}

/** A real AI service is configured (needed for the AI chat). */
export const aiConfigured = () => aiProvider() !== null;

/** Model id(s) of the active provider, shown to users. "a+b" means b answers when a is busy. */
export const aiModel = () =>
  aiProvider() === "gemini" ? (GEMINI_FALLBACK_MODEL && GEMINI_FALLBACK_MODEL !== GEMINI_MODEL ? `${GEMINI_MODEL}+${GEMINI_FALLBACK_MODEL}` : GEMINI_MODEL) : CLAUDE_MODEL;

export class ChatError extends Error {
  /** detail: a short, content-free diagnostic such as "gemini_503" (safe to show; never includes keys or text). */
  constructor(
    public kind: "not_configured" | "rate_limited" | "upstream" | "refused" | "bad_output",
    public detail?: string,
  ) {
    super(kind);
  }
}
