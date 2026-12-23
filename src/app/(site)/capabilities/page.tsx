import { CapabilitiesIndex } from "@/components/site/capabilities-index";
import { CAPABILITIES, CAPABILITIES_PATH, capabilityPath } from "@/data/capabilities";
import { createPageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { capabilityOverview, localizedCapability } from "@/i18n/capabilities";
import { localizedPath, resolveLocale } from "@/i18n/routing";
import { commonText } from "@/i18n/common";

type Props = { params: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const overview = capabilityOverview(locale);
  return createPageMetadata({
    locale,
    title: overview.seoTitle,
    description: overview.seoDescription,
    path: CAPABILITIES_PATH,
    image: { url: overview.heroImage.src, alt: overview.heroImage.alt },
  });
}

export default async function CapabilitiesPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const overview = capabilityOverview(locale);
  const capabilities = CAPABILITIES.map((item) => localizedCapability(locale, item));
  const site = getSiteUrl();
  const path = site + localizedPath(locale, CAPABILITIES_PATH);
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${path}#page`,
        url: path,
        inLanguage: locale,
        name: overview.h1,
        description: overview.seoDescription,
        image: `${site}${overview.heroImage.src}`,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: capabilities.map((capability, index) => ({
            "@type": "ListItem", position: index + 1, name: capability.navTitle, url: site + localizedPath(locale, capabilityPath(capability.slug)),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: commonText(locale, "Home"), item: site + localizedPath(locale, "/") },
          { "@type": "ListItem", position: 2, name: commonText(locale, "Capabilities"), item: path },
        ],
      },
    ],
  };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
    <CapabilitiesIndex locale={locale} overview={overview} capabilities={capabilities} />
  </>;
}
