/**
 * Tiny hash router for the offline demo file (file:// has no server routes).
 * "#/analysis/123?x=1" plays the role of the Next.js path "/analysis/123?x=1".
 */
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function current(): string {
  const h = window.location.hash.slice(1);
  return h.startsWith("/") ? h : "/";
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("hashchange", fn);
  window.addEventListener("popstate", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("hashchange", fn);
    window.removeEventListener("popstate", fn);
  };
}

export function navigate(href: string, replace = false) {
  const target = `#${href.startsWith("/") ? href : `/${href}`}`;
  if (replace) window.history.replaceState(null, "", target);
  else window.history.pushState(null, "", target);
  notify();
  window.scrollTo(0, 0);
}

export function useLocation(): string {
  return useSyncExternalStore(subscribe, current, () => "/");
}

export function splitLocation(loc: string) {
  const i = loc.indexOf("?");
  return { pathname: i < 0 ? loc : loc.slice(0, i), search: i < 0 ? "" : loc.slice(i + 1) };
}
