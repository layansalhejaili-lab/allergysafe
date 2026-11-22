import { parseRecipeHtml } from "./parse";
import { isAllowedByRobots } from "./robots";
import { ExtractError, type ExtractResult } from "./types";
import { assertPublicHost, normalizeUrl } from "./url";

export const USER_AGENT =
  "Mozilla/5.0 (compatible; AllergySafe/0.1; educational recipe allergen checker; AI418 student prototype)";
const TIMEOUT_MS = 12_000;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;

async function readLimited(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new ExtractError("too_large");
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  const charset = /charset=([^;]+)/i.exec(res.headers.get("content-type") ?? "")?.[1]?.trim() ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(buf);
  } catch {
    return new TextDecoder("utf-8").decode(buf);
  }
}

/** Fetches a public page with manual redirects so every hop is re-checked. */
export async function fetchPage(start: URL, signal: AbortSignal): Promise<{ url: URL; html: string }> {
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHost(url);
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "Accept-Language": "en,ar;q=0.8",
        },
      });
    } catch (e) {
      if (signal.aborted) throw new ExtractError("timeout");
      const code = (e as { cause?: { code?: string } })?.cause?.code ?? "";
      if (["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ECONNRESET", "EHOSTUNREACH", "ENETUNREACH"].includes(code)) {
        throw new ExtractError("unreachable", code);
      }
      throw new ExtractError("network", code || (e as Error).message);
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      const next = normalizeUrl(new URL(res.headers.get("location")!, url).toString());
      url = next;
      continue;
    }
    if (res.status === 404 || res.status === 410) throw new ExtractError("not_found", String(res.status));
    if (res.status === 401 || res.status === 403 || res.status === 429 || res.status === 451) {
      throw new ExtractError("blocked", String(res.status));
    }
    if (res.status >= 500) throw new ExtractError("unreachable", String(res.status));
    if (!res.ok) throw new ExtractError("network", String(res.status));
    const type = res.headers.get("content-type") ?? "";
    if (type && !/html|xml/i.test(type)) throw new ExtractError("not_html", type);
    const html = await readLimited(res);
    if (/<title>\s*(just a moment|attention required|access denied)/i.test(html.slice(0, 4000))) {
      throw new ExtractError("blocked", "challenge");
    }
    return { url, html };
  }
  throw new ExtractError("unreachable", "too many redirects");
}

/** Full pipeline: validate → robots.txt → fetch → parse. Returns a typed error instead of throwing. */
export async function extractRecipe(input: string): Promise<ExtractResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = normalizeUrl(input);
    await assertPublicHost(url);
    if (!(await isAllowedByRobots(url, USER_AGENT, controller.signal))) throw new ExtractError("blocked", "robots.txt");
    const page = await fetchPage(url, controller.signal);
    let recipe;
    try {
      recipe = parseRecipeHtml(page.html, page.url);
    } catch (e) {
      // Some sites redirect by region or remove pages by sending visitors to the home page.
      if (e instanceof ExtractError && e.code === "not_recipe" && page.url.pathname === "/" && url.pathname !== "/") {
        throw new ExtractError("not_recipe", `redirect_home:${page.url.hostname}`);
      }
      throw e;
    }
    return { ok: true, recipe: { ...recipe, extractedAt: new Date().toISOString() } };
  } catch (e) {
    if (e instanceof ExtractError) return { ok: false, code: e.code, detail: e.detail };
    if (controller.signal.aborted) return { ok: false, code: "timeout" };
    return { ok: false, code: "network", detail: (e as Error)?.message };
  } finally {
    clearTimeout(timer);
  }
}
