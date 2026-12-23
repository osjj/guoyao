import type { MetadataRoute } from "next";
import { CAPABILITIES, CAPABILITIES_OVERVIEW, CAPABILITIES_PATH } from "@/data/capabilities";
import { getPublishedBlogSitemapEntries } from "@/lib/public-blog";
import { languageAlternates, locales, localizedPath } from "@/i18n/routing";
import { getSiteUrl } from "@/lib/site-url";
import { getPublishedCaseStudySitemapEntries } from "@/lib/public-case-studies";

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

  // CMS article bodies remain English until a full translation is available.
  const pages = [
    { path: "/", image: "/images/home-projects/extra/cartier-night.webp" },
    { path: "/about", image: "https://media.guoyaometal.com/about/hero-factory.webp" },
    { path: CAPABILITIES_PATH, image: CAPABILITIES_OVERVIEW.heroImage.src },
    ...CAPABILITIES.map(({ slug, heroImage }) => ({
      path: `${CAPABILITIES_PATH}/${slug}`, image: heroImage.src,
    })),
    { path: "/blog", image: null },
    { path: "/case-studies", image: null },
  ];
  return [
    ...pages.flatMap(({ path, image }) => locales.map((locale) => ({
      url: baseUrl + localizedPath(locale, path),
      alternates: { languages: languageAlternates(path, baseUrl) },
      images: sitemapImages(image, baseUrl),
    }))),
    ...caseStudies.map((study) => ({
      url: `${baseUrl}/case-studies/${study.slug}`,
      lastModified: study.updatedAt,
      images: sitemapImages(study.coverImage, baseUrl),
    })),
    ...articles.map((article) => ({
      url: `${baseUrl}/blog/${article.slug}`,
      lastModified: article.updatedAt,
      images: sitemapImages(article.coverImage, baseUrl),
    })),
  ];
}
