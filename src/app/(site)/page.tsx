import { Style13FoldedAlloy } from "@/components/site/home-styles/style-13-folded-alloy";
import { loadEditorialContent } from "@/components/site/metal-editorial";
import { FEATURED_ARTICLE, PREFERRED_FEATURED_ARTICLE_SLUG } from "@/data/homepage-redesign-data";
import { getEditorialSeo } from "@/lib/editorial-seo";
import { getPublishedBlogPostBySlug } from "@/lib/public-blog";
import { createPageMetadata } from "@/lib/seo";
import { getHomeMessages } from "@/i18n/home";
import { localizeEditorial } from "@/i18n/editorial-content";
import { resolveLocale } from "@/i18n/routing";

export const revalidate = 300;

type Props = { params: Promise<{ locale?: string }> };

const copy = {
  en: {
    title: "GUOYAO METAL | Custom Architectural Metalwork",
    description: "Custom architectural metal facades, curved cladding, sculptural staircases, and luxury display vitrines, engineered and trial-assembled by Guoyao Metal.",
    alt: "Illuminated geometric architectural metal storefront facade at night",
  },
  fr: {
    title: "GUOYAO METAL | Métallerie architecturale sur mesure",
    description: "Guoyao Metal conçoit et préassemble en atelier des façades métalliques, habillages courbes, escaliers sculpturaux et vitrines de luxe sur mesure.",
    alt: "Façade métallique géométrique d’une boutique éclairée la nuit",
  },
  es: {
    title: "GUOYAO METAL | Metalistería arquitectónica a medida",
    description: "Guoyao Metal diseña y premonta fachadas metálicas, revestimientos curvos, escaleras escultóricas y vitrinas de lujo a medida.",
    alt: "Fachada metálica geométrica de una tienda iluminada de noche",
  },
  ar: {
    title: "GUOYAO METAL | أعمال معدنية معمارية حسب الطلب",
    description: "تصمّم Guoyao Metal واجهات معدنية وكسوات منحنية وسلالم منحوتة وخزائن عرض فاخرة حسب الطلب، وتختبر تجميعها في الورشة.",
    alt: "واجهة متجر معدنية بنقوش هندسية مضاءة ليلًا",
  },
  pt: {
    title: "GUOYAO METAL | Metalurgia arquitetônica sob medida",
    description: "A Guoyao Metal projeta e faz a pré-montagem de fachadas metálicas, revestimentos curvos, escadas esculturais e vitrines de luxo sob medida.",
    alt: "Fachada metálica geométrica de uma loja iluminada à noite",
  },
};

export async function generateMetadata({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const { title, description, alt } = copy[locale];
  return createPageMetadata({
    locale, title, description, path: "/",
    image: { url: "/images/redesign/cartier-night-lattice.webp", alt },
  });
}

export default async function HomePage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const [messages, preferred] = await Promise.all([
    getHomeMessages(locale),
    loadEditorialContent(getPublishedBlogPostBySlug(PREFERRED_FEATURED_ARTICLE_SLUG)).catch(() => null),
  ]);
  if (!preferred) return <Style13FoldedAlloy messages={messages} />;

  const seo = getEditorialSeo("blog", preferred);
  const article = localizeEditorial(locale, preferred);
  return <Style13FoldedAlloy messages={messages} featuredArticle={{
    href: `/blog/${preferred.slug}`,
    kicker: FEATURED_ARTICLE.kicker,
    title: locale === "en" ? seo.title : article.title,
    summary: locale === "en" ? seo.description : article.excerpt,
    image: { src: preferred.coverImage, alt: article.coverImageAlt },
  }} />;
}
