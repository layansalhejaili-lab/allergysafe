import { lookup } from "node:dns/promises";
import net from "node:net";
import { socialPlatform } from "./social";
import { ExtractError } from "./types";

/**
 * Turns user input into a safe public http(s) URL or throws ExtractError("invalid_url").
 * Adds https:// when the scheme is missing (people often paste "site.com/recipe").
 */
export function normalizeUrl(input: string): URL {
  const raw = (input ?? "").trim();
  if (!raw || raw.length > 2048 || /\s/.test(raw)) throw new ExtractError("invalid_url");
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new ExtractError("invalid_url");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new ExtractError("invalid_url", "scheme");
  if (url.username || url.password) throw new ExtractError("invalid_url", "credentials");
  if (url.port && url.port !== "80" && url.port !== "443") throw new ExtractError("invalid_url", "port");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new ExtractError("private_address");
  } else if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") {
    throw new ExtractError("invalid_url", "host");
  }
  const social = socialPlatform(host);
  if (social) throw new ExtractError("social_media", social);
  url.hash = "";
  return url;
}

/** Resolves the host and refuses private, loopback and link-local addresses (SSRF guard). */
export async function assertPublicHost(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new ExtractError("private_address");
    return;
  }
  let addrs: { address: string }[];
  try {
    addrs = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new ExtractError("unreachable", "dns");
  }
  if (!addrs.length) throw new ExtractError("unreachable", "dns");
  if (addrs.some((a) => isPrivateIp(a.address))) throw new ExtractError("private_address");
}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  const v = ip.toLowerCase();
  if (v === "::" || v === "::1") return true;
  if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v);
}
