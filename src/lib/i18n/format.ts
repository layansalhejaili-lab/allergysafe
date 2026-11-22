import type { Locale } from "./dict";
import { ALLERGEN_BY_ID, type AllergenId } from "../allergens/data";

const numberLocale = (l: Locale) => (l === "ar" ? "ar-u-nu-arab" : "en-GB");

export function formatNumber(n: number, locale: Locale): string {
  return new Intl.NumberFormat(numberLocale(locale)).format(n);
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(numberLocale(locale), { dateStyle: "medium" }).format(new Date(iso));
}

export function formatDateTime(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(numberLocale(locale), { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export function allergenName(id: AllergenId, locale: Locale): string {
  return ALLERGEN_BY_ID[id]?.name[locale] ?? id;
}

export function listFormat(items: string[], locale: Locale): string {
  return new Intl.ListFormat(locale === "ar" ? "ar" : "en-GB", { style: "long", type: "conjunction" }).format(items);
}
