import "server-only";

/**
 * Light abuse protection for the two public endpoints (no accounts in this prototype):
 * - same-origin check, so other websites can't call them from a visitor's browser;
 * - a per-IP sliding window. It is in memory, so on serverless hosting each instance
 *   counts separately: a best-effort limit. The Anthropic monthly spend cap is the hard limit.
 */
const windows = new Map<string, number[]>();

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "local").trim();
}

export function rateLimited(bucket: string, req: Request, limit: number, windowMs: number): boolean {
  const key = `${bucket}:${clientIp(req)}`;
  const t = Date.now();
  const hits = (windows.get(key) ?? []).filter((x) => t - x < windowMs);
  if (hits.length >= limit) {
    windows.set(key, hits);
    return true;
  }
  hits.push(t);
  windows.set(key, hits);
  if (windows.size > 5000) windows.clear();
  return false;
}

export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers may omit it
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}
