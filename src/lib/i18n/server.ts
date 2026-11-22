import "server-only";
import { cookies } from "next/headers";
import { DICTS, type Locale } from "./dict";

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get("lang")?.value;
  return c === "ar" ? "ar" : "en";
}

export async function getDict() {
  const locale = await getLocale();
  return { locale, t: DICTS[locale], dir: locale === "ar" ? ("rtl" as const) : ("ltr" as const) };
}

export type Prefs = { theme: "light" | "dark" | null; fontStep: number };

export async function getDisplayPrefs(): Promise<Prefs> {
  const jar = await cookies();
  const theme = jar.get("theme")?.value;
  const fs = Number(jar.get("fs")?.value ?? "0");
  return {
    theme: theme === "dark" || theme === "light" ? theme : null,
    fontStep: Number.isInteger(fs) && fs >= -1 && fs <= 4 ? fs : 0,
  };
}
