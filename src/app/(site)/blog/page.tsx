import { editorial, editorialDate } from "@/i18n/editorial";
import { localizeEditorial } from "@/i18n/editorial-content";
import { resolveLocale } from "@/i18n/routing";
import { createPageMetadata } from "@/lib/seo";
import { getPublishedBlogPostSummaries } from "@/lib/public-blog";
import { loadEditorialContent } from "@/components/site/metal-editorial";
import { BlogArchive, type BlogArchiveArticle } from "@/components/site/blog-archive";
import { SITE_NAME } from "@/lib/site-identity";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const t = editorial(locale);
  return createPageMetadata({
    locale,
    title: `${t("journalTitle")} | ${SITE_NAME}`,
    description: t("journalDescription"),
    path: "/blog",
    image: { url: "/images/home-projects/extra/entrance-joint-detail.webp", alt: t("journalImage") },
  });
}

export default async function BlogPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const t = editorial(locale);
  const summaries = await loadEditorialContent(getPublishedBlogPostSummaries());
  const articles: BlogArchiveArticle[] = summaries.map((post) => localizeEditorial(locale, {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    category: post.category,
    readTime: t("readTime", post.readTimeMinutes),
    coverImage: post.coverImage,
    coverImageAlt: post.coverImageAlt,
    coverImageFit: post.coverImageFit,
    featured: post.featured,
    publishedAt: post.publishedAt,
    publishedLabel: editorialDate(locale, post.publishedAt),
  }));

  return <BlogArchive articles={articles} />;
}
