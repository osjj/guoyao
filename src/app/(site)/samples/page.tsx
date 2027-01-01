import { faqSchema } from "@/components/site/buyer-faq";
import { FinishSamples } from "@/components/site/finish-samples";
import { SAMPLES_PATH } from "@/data/commercial-paths";
import { samplesPage } from "@/data/samples";
import { commonText } from "@/i18n/common";
import { localizedPath, resolveLocale } from "@/i18n/routing";
import { createPageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";

type Props = { params: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const page = samplesPage(locale);
  return createPageMetadata({
    locale,
    path: SAMPLES_PATH,
    title: page.seoTitle,
    description: page.seoDescription,
    image: { url: page.heroImage.src, alt: page.heroImage.alt },
  });
}

export default async function SamplesPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const page = samplesPage(locale);
  const site = getSiteUrl();
  const url = site + localizedPath(locale, SAMPLES_PATH);
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        url,
        inLanguage: locale,
        name: page.h1,
        description: page.seoDescription,
        about: { "@id": `${url}#service` },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: page.swatches.map(({ name, photo }, index) => ({
            "@type": "ListItem", position: index + 1, name, image: site + photo.src,
          })),
        },
      },
      {
        "@type": "Service",
        "@id": `${url}#service`,
        url,
        name: page.h1,
        serviceType: page.inquiryProductName,
        description: page.seoDescription,
        image: site + page.heroImage.src,
        provider: { "@id": `${site}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: commonText(locale, "Home"), item: site + localizedPath(locale, "/") },
          { "@type": "ListItem", position: 2, name: commonText(locale, "Finish samples"), item: url },
        ],
      },
      faqSchema(locale, page.buyerFaqs),
    ],
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
    <FinishSamples locale={locale} page={page} />
  </>;
}
