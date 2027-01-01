export const translatedLocales = ["fr", "es", "ar", "pt"] as const;
export const locales = ["en", ...translatedLocales] as const;
export type Locale = (typeof locales)[number];
export type TranslatedLocale = (typeof translatedLocales)[number];

export const languageNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
  ar: "العربية",
  pt: "Português",
};

export function isTranslatedLocale(value: string): value is TranslatedLocale {
  return translatedLocales.some((code) => code === value);
}

export function resolveLocale(value?: string): Locale {
  return value && isTranslatedLocale(value) ? value : "en";
}

export function unlocalizedPath(path: string) {
  const prefix = path.match(/^\/([^/?#]+)/)?.[1];
  if (!prefix || !isTranslatedLocale(prefix)) return path;
  const rest = path.slice(prefix.length + 1);
  return rest.startsWith("/") ? rest : `/${rest}`;
}

// Only localize public routes. The site also uses Next links for full-size photos.
export function localizedPath(locale: Locale, href: string) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const path = unlocalizedPath(href);
  if (!/^\/(?:(?:about|capabilities|case-studies|blog|samples)(?:\/[^?#]*)?)?(?:[?#]|$)/.test(path)) return href;
  if (locale === "en") return path;
  return `/${locale}${path.replace(/^\/(?=[?#]|$)/, "")}`;
}

export function languageAlternates(path: string, origin = "") {
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[locale] = origin + localizedPath(locale, path);
  languages["x-default"] = languages.en;
  return languages;
}
