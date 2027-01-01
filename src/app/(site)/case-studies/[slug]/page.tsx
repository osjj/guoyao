import type { Metadata } from "next";
import { localizeEditorial } from "@/i18n/editorial-content";
import { resolveLocale, type Locale } from "@/i18n/routing";
import { localizedBody } from "@/i18n/editorial-body";
import { graphLocales } from "@/lib/seo";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPublishedCaseStudy } from "@/lib/public-case-studies";
import { SITE_NAME } from "@/lib/site-identity";
import { createEditorialDetailLoader } from "@/lib/editorial-request";
import { getSiteUrl } from "@/lib/site-url";
import { getEditorialSeo } from "@/lib/editorial-seo";
import { MetalCaseStudyArticle } from "@/components/site/metal-case-study-article";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string; locale?: string }> };
const loadStudy = createEditorialDetailLoader(getPublishedCaseStudy);
const getStudy = cache(async (slug: string, locale: Locale) => {
  const source = await loadStudy(slug);
  if (!source) notFound();
  const { introduction, stats, video, sections, conclusion, relatedLinks } = source;
  const body = await localizedBody("case-studies", source, locale, {
    introduction, stats, video, sections, conclusion, relatedLinks,
  });
  return { study: { ...localizeEditorial(locale, source), ...body.translated }, body };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale: language } = await params;
  const locale = resolveLocale(language);
  const { study, body } = await getStudy(slug, locale);
  const seo = getEditorialSeo("case-studies", study);
  return {
    title: seo.absoluteTitle ? { absolute: seo.title } : seo.title,
    description: seo.description,
    ...body.metadata,
    authors: [{ name: SITE_NAME, url: `${getSiteUrl()}/` }],
    openGraph: {
      title: seo.title, description: seo.description, type: "article", siteName: SITE_NAME,
      url: body.metadata.alternates.canonical, modifiedTime: study.updatedAt,
      locale: graphLocales[body.bodyLocale],
      authors: [`${getSiteUrl()}/`],
      ...(study.coverImage ? { images: [{ url: study.coverImage, alt: study.coverImageAlt || study.title }] } : {}),
    },
    twitter: {
      card: study.coverImage ? "summary_large_image" : "summary",
      title: seo.title, description: seo.description,
      ...(study.coverImage ? { images: [{ url: study.coverImage, alt: study.coverImageAlt || study.title }] } : {}),
    },
  };
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug, locale: language } = await params;
  const locale = resolveLocale(language);
  const { study, body } = await getStudy(slug, locale);
  return <MetalCaseStudyArticle study={study} locale={locale} bodyLocale={body.bodyLocale} />;
}
