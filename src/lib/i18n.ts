import en from "@/locales/en.json";
import te from "@/locales/te.json";

export type Locale = "en" | "te";
export type Dictionary = typeof en;

const dictionaries: Record<Locale, Dictionary> = {
  en,
  te,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? en;
}

export function normalizeLocale(value: string | undefined | null): Locale {
  return value === "te" ? "te" : "en";
}
