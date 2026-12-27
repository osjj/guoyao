import type { EditorialKind } from "@/lib/editorial-seo";
import { bodies, type BodyFields } from "./bodies";
import { languageAlternates, localizedPath, type Locale } from "./routing";

type Revision = { slug: string; updatedAt: string | Date };

// The sitemap only needs the manifest. Load the body on its own detail route.
export function translatedRevision(kind: EditorialKind, source: Revision) {
  const entry = bodies[`${kind}/${source.slug}`];
  const updatedAt = source.updatedAt instanceof Date ? source.updatedAt.toISOString() : source.updatedAt;
  return entry?.updatedAt === updatedAt ? entry : undefined;
}

const nonTextKeys = new Set(["id", "file", "url", "href", "poster", "type", "style", "alignment", "version"]);

// Field paths address Editor.js blocks and case sections independently of JSON key order.
// Retain all media, identifiers and link destinations from the published CMS record.
export function translateFields<T extends object>(source: T, fields: BodyFields, locale: Locale): T | null {
  const copy = structuredClone(source);
  let matched = 0;
  function visit(node: object, prefix: string): boolean {
    for (const [key, value] of Object.entries(node)) {
      if (nonTextKeys.has(key)) continue;
      const path = prefix + key;
      if (value && typeof value === "object") {
        if (!visit(value, path + ".")) return false;
      } else if (typeof value === "string" && value.trim()) {
        const field = fields[path];
        const anchors = value.match(/<a [^>]+>/g) ?? [];
        if (!field?.[locale]?.trim() || field.en !== value.replace(/<a [^>]+>/g, "<a>")) return false;
        if ((field[locale].match(/<a>/g) ?? []).length !== anchors.length) return false;
        let index = 0;
        const text = field[locale].replace(/<a>/g, () => anchors[index++]);
        Reflect.set(node, key, text);
        matched++;
      }
    }
    return true;
  }
  return visit(copy, "") && matched > 0 && matched === Object.keys(fields).length ? copy : null;
}

export async function localizedBody<T extends object>(
  kind: EditorialKind, source: Revision, locale: Locale, content: T | null,
) {
  const entry = translatedRevision(kind, source);
  const translated = content && entry ? translateFields(content, await entry.load(), locale) : null;
  const bodyLocale: Locale = translated ? locale : "en";
  const path = `/${kind}/${source.slug}`;
  const canonical = localizedPath(bodyLocale, path);
  return {
    translated,
    bodyLocale,
    metadata: {
      ...(locale !== bodyLocale && { robots: { index: false, follow: true } }),
      alternates: { canonical, ...(translated && { languages: languageAlternates(path) }) },
    },
  };
}
