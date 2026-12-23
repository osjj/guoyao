import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CapabilityDetail } from "@/components/site/capability-detail";
import { loadEditorialContent } from "@/components/site/metal-editorial";
import { CAPABILITIES, CAPABILITIES_PATH, capabilityPath, getCapabilityBySlug } from "@/data/capabilities";
import { getPublishedCaseStudySummaries } from "@/lib/public-case-studies";
import { getPublishedBlogPostSummaries } from "@/lib/public-blog";
import { createPageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { localizedCapability } from "@/i18n/capabilities";
import { localizedPath, resolveLocale } from "@/i18n/routing";
import { commonText } from "@/i18n/common";
import { localizeEditorial } from "@/i18n/editorial-content";

export const dynamic = "force-dynamic";
export const dynamicParams = false;

type Props = { params: Promise<{ locale?: string; slug: string }> };

export function generateStaticParams() {
  return CAPABILITIES.map(({ slug }) => ({ slug }));
}

async function resolveCapability(params: Props["params"]) {
  const { slug, locale: language } = await params;
  const locale = resolveLocale(language);
  const capability = getCapabilityBySlug(slug);
  if (!capability) notFound();
  return { locale, capability: localizedCapability(locale, capability) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, capability } = await resolveCapability(params);
  return createPageMetadata({
    locale,
    title: capability.seoTitle,
    description: capability.seoDescription,
    path: capabilityPath(capability.slug),
    image: { url: capability.heroImage.src, alt: capability.heroImage.alt },
  });
}

export default async function CapabilityPage({ params }: Props) {
  const { locale, capability } = await resolveCapability(params);
  const [studies, posts] = await Promise.all([
    loadEditorialContent(getPublishedCaseStudySummaries()).catch(() => []),
    loadEditorialContent(getPublishedBlogPostSummaries()).catch(() => []),
  ]);
  const caseStudies = studies.filter(({ category }) => category === capability.categoryMatch)
    .map((study) => localizeEditorial(locale, study));
  const postBySlug = new Map(posts.map((post) => [post.slug, post]));
  const articles = capability.relatedBlogSlugs.flatMap((slug) => {
    const post = postBySlug.get(slug);
    return post ? [localizeEditorial(locale, post)] : [];
  });
  const site = getSiteUrl();
  const path = site + localizedPath(locale, capabilityPath(capability.slug));
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${path}#service`,
        url: path,
        name: capability.inquiryProductName,
        serviceType: capability.navTitle,
        description: capability.seoDescription,
        image: `${site}${capability.heroImage.src}`,
        provider: { "@id": `${site}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: commonText(locale, "Home"), item: site + localizedPath(locale, "/") },
          { "@type": "ListItem", position: 2, name: commonText(locale, "Capabilities"), item: site + localizedPath(locale, CAPABILITIES_PATH) },
          { "@type": "ListItem", position: 3, name: capability.navTitle, item: path },
        ],
      },
      {
        "@type": "FAQPage",
        inLanguage: locale,
        mainEntity: capability.buyerFaqs.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
    <CapabilityDetail locale={locale} capability={capability} caseStudies={caseStudies} articles={articles} />
  </>;
}
