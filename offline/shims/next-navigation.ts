/** Offline stand-in for next/navigation, backed by the hash router. */
import { useMemo } from "react";
import { navigate, splitLocation, useLocation } from "../router";

const router = {
  push: (href: string) => navigate(href),
  replace: (href: string) => navigate(href, true),
  back: () => window.history.back(),
  forward: () => window.history.forward(),
  refresh: () => {},
  prefetch: () => {},
};

export function useRouter() {
  return router;
}

export function usePathname(): string {
  return splitLocation(useLocation()).pathname;
}

export function useSearchParams(): URLSearchParams {
  const { search } = splitLocation(useLocation());
  return useMemo(() => new URLSearchParams(search), [search]);
}
