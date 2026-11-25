import "server-only";
import { ChatError } from "./ai";

/**
 * DeepL API client for recipe translation (separate from the Gemini chat).
 * Free keys end in ":fx" and use api-free.deepl.com; DeepL documents "Start free, no credit card
 * required" (developer page, read 25 Nov 2026). Over the quota it answers HTTP 456 (blocked, not billed).
 * The key stays on the server and goes in the Authorization header.
 */
export const deeplConfigured = () => !!process.env.DEEPL_API_KEY?.trim();

function endpoint(key: string): string {
  const custom = process.env.DEEPL_API_URL?.trim();
  if (custom) return custom.replace(/\/+$/, "");
  return key.endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com";
}

/** Numbers, fractions and number ranges: wrapped in <n> tags that DeepL is told not to touch. */
const QUANTITY = /[0-9٠-٩]+(?:[.,/:][0-9٠-٩]+)*|[¼½¾⅓⅔⅛⅜⅝⅞]/g;

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unescapeXml = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** "225 g butter" → "<n>225</n> g butter" (XML-escaped). Exported for tests. */
export function protectQuantities(text: string): string {
  return escapeXml(text).replace(QUANTITY, (m) => `<n>${m}</n>`);
}

/** Returns the plain text and the protected values found, so callers can check none changed. */
export function restoreQuantities(xml: string): { text: string; values: string[] } {
  const values: string[] = [];
  const text = xml.replace(/<n>([\s\S]*?)<\/n>/g, (_m, v: string) => {
    values.push(v);
    return v;
  });
  return { text: unescapeXml(text.replace(/<\/?n>/g, "")).replace(/[ \t]{2,}/g, " ").trim(), values };
}

const MAX_ITEMS = 50;
const MAX_BYTES = 90_000; // DeepL's documented request limit is 128 KiB

/**
 * Translates strings with every quantity protected. Throws ChatError on any failure:
 * - deepl_456: monthly free quota used up (blocked, not billed)
 * - deepl_429 / deepl_5xx: busy (retried once)
 * - deepl_403: bad key
 * - quantities_changed: a protected number came back different (never shown as a translation)
 */
export async function deeplTranslate(texts: string[], source: "en" | "ar", target: "en" | "ar"): Promise<string[]> {
  const key = process.env.DEEPL_API_KEY?.trim();
  if (!key) throw new ChatError("not_configured");
  const protectedTexts = texts.map(protectQuantities);
  const batches: number[][] = [];
  let current: number[] = [];
  let bytes = 0;
  protectedTexts.forEach((t, i) => {
    const size = Buffer.byteLength(t) + 16;
    if (current.length && (current.length >= MAX_ITEMS || bytes + size > MAX_BYTES)) {
      batches.push(current);
      current = [];
      bytes = 0;
    }
    current.push(i);
    bytes += size;
  });
  if (current.length) batches.push(current);

  const out: string[] = new Array(texts.length);
  for (const batch of batches) {
    const translated = await requestWithRetry(key, batch.map((i) => protectedTexts[i]), source, target);
    if (translated.length !== batch.length) throw new ChatError("bad_output", "deepl_count");
    batch.forEach((idx, j) => {
      const before = restoreQuantities(protectedTexts[idx]).values;
      const after = restoreQuantities(translated[j]);
      if (before.join("\u0000") !== after.values.join("\u0000")) throw new ChatError("bad_output", "quantities_changed");
      out[idx] = after.text;
    });
  }
  return out;
}

async function requestWithRetry(key: string, text: string[], source: "en" | "ar", target: "en" | "ar"): Promise<string[]> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestOnce(key, text, source, target);
    } catch (e) {
      const busy = e instanceof ChatError && /^deepl_(429|5\d\d)$/.test(e.detail ?? "");
      if (!busy || attempt >= 1) throw e;
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
}

async function requestOnce(key: string, text: string[], source: "en" | "ar", target: "en" | "ar"): Promise<string[]> {
  let res: Response;
  try {
    res = await fetch(`${endpoint(key)}/v2/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `DeepL-Auth-Key ${key}` },
      body: JSON.stringify({
        text,
        source_lang: source === "ar" ? "AR" : "EN",
        target_lang: target === "ar" ? "AR" : "EN-US",
        tag_handling: "xml",
        ignore_tags: ["n"],
        preserve_formatting: true,
        context: "Lines from a cooking recipe (ingredients with quantities, and cooking steps).",
      }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
  } catch (e) {
    const name = (e as Error)?.name;
    console.error("DeepL request failed", name);
    throw new ChatError("upstream", name === "TimeoutError" ? "deepl_timeout" : "deepl_network");
  }
  if (!res.ok) {
    console.error("DeepL API error", res.status, res.headers.get("x-trace-id") ?? "");
    if (res.status === 456) throw new ChatError("rate_limited", "deepl_456");
    if (res.status === 429) throw new ChatError("rate_limited", "deepl_429");
    throw new ChatError("upstream", `deepl_${res.status}`);
  }
  const body = (await res.json().catch(() => null)) as { translations?: { text?: unknown }[] } | null;
  const list = body?.translations;
  if (!Array.isArray(list) || list.some((t) => typeof t?.text !== "string")) throw new ChatError("bad_output", "deepl_shape");
  return list.map((t) => t.text as string);
}
