import { editorial } from "@/i18n/editorial";
import { localizeEditorial } from "@/i18n/editorial-content";
import { resolveLocale } from "@/i18n/routing";
import { createPageMetadata } from "@/lib/seo";
import { getPublishedCaseStudySummaries } from "@/lib/public-case-studies";
import { loadEditorialContent } from "@/components/site/metal-editorial";
import { CaseStudiesArchive } from "@/components/site/case-studies-archive";
import { SITE_NAME } from "@/lib/site-identity";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const t = editorial(locale);
  return createPageMetadata({
    locale,
    title: `${t("casesTitle")} | ${SITE_NAME}`,
    description: t("casesDescription"),
    path: "/case-studies",
    image: { url: "/images/home-projects/column-assembly.webp", alt: t("casesImage") },
  });
}

export default async function CaseStudiesPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const studies = await loadEditorialContent(getPublishedCaseStudySummaries());
  return <CaseStudiesArchive studies={studies.map((study) => localizeEditorial(locale, study))} />;
}
