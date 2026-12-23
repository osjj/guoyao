import type { Metadata } from "next";
import { localizeEditorial } from "@/i18n/editorial-content";
import { resolveLocale } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPublishedCaseStudy } from "@/lib/public-case-studies";
import { SITE_NAME } from "@/lib/site-identity";
import { loadEditorialContent } from "@/components/site/metal-editorial";
import { getSiteUrl } from "@/lib/site-url";
import { getEditorialSeo } from "@/lib/editorial-seo";
import { MetalCaseStudyArticle } from "@/components/site/metal-case-study-article";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string; locale?: string }> };
const getStudy = cache((slug: string) => loadEditorialContent(getPublishedCaseStudy(slug)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale: language } = await params;
  const locale = resolveLocale(language);
  const source = await getStudy(slug);
  if (!source) notFound();
  const study = localizeEditorial(locale, source);
  const seo = getEditorialSeo("case-studies", study);
  return {
    title: seo.title, description: seo.description,
    // The full CMS text remains English. Only its canonical article should be indexed.
    ...(locale !== "en" && { robots: { index: false, follow: true } }),
    alternates: { canonical: `/case-studies/${study.slug}` },
    authors: [{ name: SITE_NAME, url: `${getSiteUrl()}/` }],
    openGraph: {
      title: seo.title, description: seo.description, type: "article", siteName: SITE_NAME,
      url: `/case-studies/${study.slug}`, modifiedTime: study.updatedAt,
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
  const source = await getStudy(slug);
  if (!source) notFound();
  const study = localizeEditorial(locale, source);

  return <MetalCaseStudyArticle study={study} locale={locale} />;
}
