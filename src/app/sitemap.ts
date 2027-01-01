import type { MetadataRoute } from "next";
import { CAPABILITIES, CAPABILITIES_OVERVIEW, CAPABILITIES_PATH, capabilityPath } from "@/data/capabilities";
import { SPECIALIZED_CAPABILITIES } from "@/data/specialized-capabilities";
import { SAMPLES_PATH } from "@/data/commercial-paths";
import { samplesPage } from "@/data/samples";
import { getPublishedBlogSitemapEntries } from "@/lib/public-blog";
import { languageAlternates, locales, localizedPath } from "@/i18n/routing";
import { getSiteUrl } from "@/lib/site-url";
import { getPublishedCaseStudySitemapEntries } from "@/lib/public-case-studies";
import { translatedRevision } from "@/i18n/editorial-body";
import type { EditorialKind } from "@/lib/editorial-seo";

export const dynamic = "force-dynamic";

function sitemapImages(value: string | null, baseUrl: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value, baseUrl);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password
      ? [url.href] : undefined;
  } catch {
    return undefined;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const [articles, caseStudies] = await Promise.all([
    getPublishedBlogSitemapEntries(),
    getPublishedCaseStudySitemapEntries(),
  ]);

  function editorialEntries(kind: EditorialKind, entries: typeof articles) {
    return entries.flatMap((entry) => {
      const path = `/${kind}/${entry.slug}`;
      const translated = translatedRevision(kind, entry);
      return (translated ? locales : (["en"] as const)).map((locale) => ({
        url: baseUrl + localizedPath(locale, path),
        lastModified: entry.updatedAt,
        ...(translated && { alternates: { languages: languageAlternates(path, baseUrl) } }),
        images: sitemapImages(entry.coverImage, baseUrl),
      }));
    });
  }

  const pages = [
    { path: "/", images: ["/images/home-projects/extra/cartier-night.webp"] },
    { path: "/about", images: ["https://media.guoyaometal.com/about/hero-factory.webp"] },
    { path: CAPABILITIES_PATH, images: [CAPABILITIES_OVERVIEW.heroImage.src] },
    ...CAPABILITIES.map(({ slug, heroImage }) => ({
      path: capabilityPath(slug), images: [heroImage.src],
    })),
    ...SPECIALIZED_CAPABILITIES.map(({ slug, heroImage, workshopProofGallery }) => ({
      path: capabilityPath(slug),
      images: [heroImage.src, ...workshopProofGallery.flatMap(({ photos }) => photos.map(({ src }) => src))],
    })),
    { path: SAMPLES_PATH, images: samplesPage("en").swatches.map(({ photo }) => photo.src) },
    { path: "/blog", images: [] },
    { path: "/case-studies", images: [] },
  ];
  return [
    ...pages.flatMap(({ path, images }) => locales.map((locale) => ({
      url: baseUrl + localizedPath(locale, path),
      alternates: { languages: languageAlternates(path, baseUrl) },
      images: images.map((image) => new URL(image, baseUrl).href),
    }))),
    ...editorialEntries("case-studies", caseStudies),
    ...editorialEntries("blog", articles),
  ];
}
