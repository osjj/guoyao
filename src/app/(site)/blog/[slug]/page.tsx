import type { Metadata } from "next";
import { localizeEditorial } from "@/i18n/editorial-content";
import { localizedBody } from "@/i18n/editorial-body";
import { localizedPath, resolveLocale, type Locale } from "@/i18n/routing";
import { parseArticleEditorJson } from "@/lib/article-content";
import { graphLocales } from "@/lib/seo";
import Image from "next/image";
import { SiteLink as Link } from "@/components/site/locale-provider";
import { commonText } from "@/i18n/common";
import { editorial, editorialCategory, editorialDate } from "@/i18n/editorial";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArticleContentRenderer, articleHeadingIds } from "@/components/site/article-content-renderer";
import { InquiryButton } from "@/components/site/inquiry-contact";
import { createEditorialDetailLoader } from "@/lib/editorial-request";
import { getPublishedBlogPostBySlug } from "@/lib/public-blog";
import { plainTextFromEditorHtml, readStoredArticleContent } from "@/lib/article-content-server";
import { getSiteUrl } from "@/lib/site-url";
import { getEditorialSeo } from "@/lib/editorial-seo";
import { SITE_NAME } from "@/lib/site-identity";
import { canOptimizeImage } from "@/lib/image-optimization";
import styles from "@/components/site/metal-editorial.module.css";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string; locale?: string }> };
const loadPost = createEditorialDetailLoader(getPublishedBlogPostBySlug);
const getArticle = cache(async (slug: string, locale: Locale) => {
  const source = await loadPost(slug);
  if (!source) notFound();
  const body = await localizedBody("blog", source, locale, parseArticleEditorJson(source.content));
  const article = localizeEditorial(locale, source);
  return {
    source,
    body,
    article: body.translated && locale !== "en"
      ? { ...article, content: JSON.stringify(body.translated) } : article,
  };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale: language } = await params;
  const locale = resolveLocale(language);
  const { article, body } = await getArticle(slug, locale);
  const seo = getEditorialSeo("blog", article);
  return {
    title: seo.absoluteTitle ? { absolute: seo.title } : seo.title,
    description: seo.description,
    ...body.metadata,
    authors: [{ name: SITE_NAME, url: `${getSiteUrl()}/` }],
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      url: body.metadata.alternates.canonical,
      locale: graphLocales[body.bodyLocale],
      title: seo.title,
      description: seo.description,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt.toISOString(),
      authors: [`${getSiteUrl()}/`],
      images: [{ url: article.coverImage, alt: article.coverImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [article.coverImage],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug, locale: language } = await params;
  const locale = resolveLocale(language);
  const { source, article, body } = await getArticle(slug, locale);
  const bodyLanguage = { lang: body.bodyLocale, dir: body.bodyLocale === "ar" ? "rtl" : "ltr" };

  const t = editorial(locale);
  const category = editorialCategory(locale, article.category);
  // Retain the original fragment targets for links and bookmarks in every language.
  const ids = articleHeadingIds(readStoredArticleContent(source.content).blocks);
  const outline: { id: string; title: string }[] = [];
  readStoredArticleContent(article.content).blocks.forEach((block, index) => {
    if (block.type !== "header") return;
    if (Number(block.data.level) === 2) {
      outline.push({ id: ids[index], title: plainTextFromEditorHtml(block.data.text) });
    }
  });

  const siteUrl = getSiteUrl();
  const blogUrl = siteUrl + localizedPath(locale, "/blog");
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: article.title,
        inLanguage: body.bodyLocale,
        description: article.excerpt,
        image: new URL(article.coverImage, siteUrl).href,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt.toISOString(),
        mainEntityOfPage: siteUrl + body.metadata.alternates.canonical,
        articleSection: category,
        author: {
          "@type": "Organization",
          "@id": `${siteUrl}/#organization`,
          name: SITE_NAME,
          url: `${siteUrl}/`,
        },
        publisher: {
          "@type": "Organization",
          "@id": `${siteUrl}/#organization`,
          name: SITE_NAME,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: commonText(locale, "Home"), item: siteUrl + localizedPath(locale, "/") },
          { "@type": "ListItem", position: 2, name: commonText(locale, "Blog"), item: blogUrl },
          {
            "@type": "ListItem",
            position: 3,
            name: article.title,
            item: `${blogUrl}/${article.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <article className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <div className={styles.detailHeroBand}>
        <header className={`${styles.container} ${styles.detailHeader}`}>
          <Link href="/blog" className={styles.back}>
            <ArrowLeft size={15} aria-hidden="true" />
            {t("backJournal")}
          </Link>
          <p className={styles.eyebrow}>{category}</p>
          <h1 dir="auto">{article.title}</h1>
          <p className={styles.detailSummary} dir="auto">{article.excerpt}</p>
          <div className={styles.meta}>
            <span>
              {t("author")} <Link href="/about">{SITE_NAME}</Link>
            </span>
            <span>
              {t("published")} <time dateTime={article.publishedAt}>{editorialDate(locale, article.publishedAt)}</time>
            </span>
            <span>
              {t("updated")}{" "}
              <time dateTime={article.updatedAt.toISOString()}>
                {editorialDate(locale, article.updatedAt)}
              </time>
            </span>
            <span>{t("readTime", article.readTimeMinutes)}</span>
          </div>
          {locale !== body.bodyLocale && <p className={styles.languageNote}>{t("englishArticle")}</p>}
        </header>

        <div className={styles.container}>
          <div
            className={`${styles.detailCover} ${
              article.coverImageFit === "contain" ? styles.contain : ""
            }`}
          >
            <Image
              src={article.coverImage}
              alt={article.coverImageAlt}
              fill
              preload
              fetchPriority="high"
              unoptimized={!canOptimizeImage(article.coverImage)}
              sizes="(min-width: 1440px) 1320px, 92vw"
            />
          </div>
        </div>
      </div>

      <div className={`${styles.container} ${styles.readingLayout}`}>
        <aside className={styles.contents}>
          <div className={styles.contentsCard}>
            {outline.length > 0 ? (
              <nav aria-label={t("contents")}>
                <p className={styles.eyebrow}>{t("contents")}</p>
                <ol {...bodyLanguage}>
                  {outline.map((item, idx) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`}>
                        <span>{String(idx + 1).padStart(2, "0")}</span>
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : (
              <p className={styles.eyebrow}>
                {t("journal")}
                <br />
                Guoyao Metal
              </p>
            )}
          </div>
        </aside>

        <div className={styles.prose} {...bodyLanguage}>
          <ArticleContentRenderer
            locale={locale}
            headingIds={ids}
            content={article.content}
            fallbackImageAlt={body.bodyLocale === "en" ? `Illustration for ${source.title}` : article.title}
          />
        </div>
      </div>

      <footer className={styles.readingEnd} id="article-inquiry">
        <div className={`${styles.container} ${styles.readingEndInner}`}>
          <div>
            <p className={styles.eyebrow}>{t("journal")}</p>
            <span>{t("perspectives")}</span>
          </div>
          <div className={styles.readingEndActions}>
            <InquiryButton
              className={styles.moltenCta}
              product={{ name: `${t("materialInquiry")} ${article.title}` }}
            >
              {t("discussMaterial")} <ArrowUpRight size={16} aria-hidden="true" />
            </InquiryButton>
            <Link href="/blog" className={styles.outlineBtn}>
              {t("exploreJournal")} <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </footer>
    </article>
  );
}
