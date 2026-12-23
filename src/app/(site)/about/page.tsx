import { AboutFoldedAlloy } from "@/components/site/about-folded-alloy";
import { REDESIGN_IMAGES } from "@/data/homepage-redesign-data";
import { createPageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { getHomeMessages } from "@/i18n/home";
import { localizedPath, resolveLocale } from "@/i18n/routing";

type Props = { params: Promise<{ locale?: string }> };
const heroImage = REDESIGN_IMAGES.escalatorPodWorkshop;

const copy = {
  en: {
    name: "About Guoyao Metal",
    title: "About Our Architectural Metalwork Workshop | GUOYAO METAL",
    description: "Meet Guoyao Metal, an architectural metalwork workshop in Guangzhou, Guangdong. See how our team engineers, fabricates, finishes, and trial-assembles custom metalwork at 1:1 scale.",
    alt: heroImage.alt,
  },
  fr: {
    name: "À propos de Guoyao Metal",
    title: "Notre atelier de métallerie architecturale | GUOYAO METAL",
    description: "Découvrez notre atelier à Guangzhou, du dessin technique à la fabrication, aux finitions et au montage à blanc à échelle réelle de nos ouvrages métalliques.",
    alt: "Extrémité cannelée d’un escalier mécanique, finition bronze champagne, sur son support en atelier à échelle réelle",
  },
  es: {
    name: "Sobre Guoyao Metal",
    title: "Nuestro taller de metalistería arquitectónica | GUOYAO METAL",
    description: "Conozca nuestro taller de Guangzhou y vea cómo diseñamos, fabricamos, acabamos y premontamos piezas metálicas a medida a escala real.",
    alt: "Extremo acanalado de una escalera mecánica en bronce champán, montado sobre un soporte en el taller a escala real",
  },
  ar: {
    name: "عن Guoyao Metal",
    title: "ورشة الأعمال المعدنية المعمارية | GUOYAO METAL",
    description: "تعرّف على فريقنا في قوانغتشو وكيف نصمم الأعمال المعدنية حسب الطلب ونصنّعها ونشطبها ونختبر تجميعها بالحجم الطبيعي في الورشة.",
    alt: "غلاف طرف سلم متحرك مخدّد بلون البرونز الشامباني على دعامات بالحجم الطبيعي في الورشة",
  },
  pt: {
    name: "Sobre a Guoyao Metal",
    title: "Nossa oficina de metalurgia arquitetônica | GUOYAO METAL",
    description: "Conheça nossa oficina em Guangzhou e veja como projetamos, fabricamos, damos acabamento e testamos a montagem de peças metálicas em escala real.",
    alt: "Extremidade canelada de uma escada rolante em bronze champanhe sobre suporte em escala real na oficina",
  },
};

export async function generateMetadata({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const { title, description, alt } = copy[locale];
  return createPageMetadata({
    locale, title, description, path: "/about",
    image: { url: heroImage.src, alt },
  });
}

export default async function AboutPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const siteUrl = getSiteUrl();
  const url = siteUrl + localizedPath(locale, "/about");
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${url}#webpage`,
    url,
    name: copy[locale].name,
    isPartOf: { "@id": `${siteUrl}/#website` },
    about: { "@id": `${siteUrl}/#organization` },
    inLanguage: locale,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <AboutFoldedAlloy messages={await getHomeMessages(locale)} />
    </>
  );
}
