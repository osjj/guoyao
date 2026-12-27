import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site-identity";
import { languageAlternates, localizedPath, type Locale } from "@/i18n/routing";

type PageMetadata = {
  title: string;
  description: string;
  path: string;
  image: { url: string; alt: string };
  locale?: Locale;
};

export const graphLocales: Record<Locale, string> = {
  en: "en_US", fr: "fr_FR", es: "es_ES", ar: "ar_SA", pt: "pt_BR",
};

export function createPageMetadata({ title, description, path, image, locale = "en" }: PageMetadata): Metadata {
  const canonical = localizedPath(locale, path);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical, languages: languageAlternates(path) },
    openGraph: {
      type: "website",
      locale: graphLocales[locale],
      siteName: SITE_NAME,
      title,
      description,
      url: canonical,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
