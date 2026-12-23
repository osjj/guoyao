"use client";

import Image from "next/image";
import { SiteLink as Link, useLocale } from "@/components/site/locale-provider";
import { editorial, editorialCategory } from "@/i18n/editorial";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { useMemo, useState, type PointerEvent } from "react";
import { canOptimizeImage } from "@/lib/image-optimization";
import { ArchiveState } from "@/components/site/metal-archive-ui";
import { HammeredBronzeCanvas } from "@/components/site/alloy-metal-canvases";
import { EmberField } from "@/components/site/home-styles/style-10-liquid-effects";
import mirror from "@/components/site/home-styles/style-10-liquid.module.css";
import styles from "./alloy-subpages.module.css";

export type BlogArchiveArticle = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  readTime: string;
  coverImage: string;
  coverImageAlt: string;
  coverImageFit?: "contain" | "cover";
  featured: boolean;
  publishedAt: string;
  publishedLabel: string;
};

const EDITORIAL_TOPICS = [
  { num: "01", title: "materials", description: "materialsDescription" },
  { num: "02", title: "architecture", description: "architectureDescription" },
  { num: "03", title: "details", description: "detailsDescription" },
] as const;

function trackCardSheen(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${((event.clientX - rect.left) / rect.width) * 100}%`);
  el.style.setProperty("--my", `${((event.clientY - rect.top) / rect.height) * 100}%`);
}

export function BlogArchive({ articles }: { articles: BlogArchiveArticle[] }) {
  const locale = useLocale();
  const t = editorial(locale);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const featured = useMemo(
    () => articles.find((article) => article.featured) ?? articles[0],
    [articles],
  );

  const remainingAll = useMemo(
    () => (featured ? articles.filter((article) => article.id !== featured.id) : []),
    [articles, featured],
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(remainingAll.map((a) => a.category).filter(Boolean)));
    return unique.length > 1 ? ["All", ...unique] : [];
  }, [remainingAll]);

  const remaining = useMemo(() => {
    if (selectedCategory === "All") return remainingAll;
    return remainingAll.filter((article) => article.category === selectedCategory);
  }, [remainingAll, selectedCategory]);

  return (
    <div className={styles.page}>
      <header className={styles.journalMasthead} aria-labelledby="journal-heading">
        <div className={styles.metalHeroCanvasWrap}>
          <HammeredBronzeCanvas className={styles.metalHeroCanvas} />
          <EmberField className={mirror.emberCanvas} density={22} />
          <div className={styles.bronzeHeroScrim} aria-hidden="true" />
        </div>

        <div className={`${mirror.container} ${styles.journalMastheadInner}`}>
          <div className={styles.mastheadStrip}>
            <span className={styles.mastheadStripLead}>
              <span className={mirror.liveDot} aria-hidden="true" />
              {t("journalStrip")}
            </span>
            <span>
              {t(articles.length === 1 ? "publishedArticle" : "publishedArticles", String(articles.length).padStart(2, "0"))}
            </span>
            <span>{t("bronzeInteraction")}</span>
          </div>

          <div className={styles.mastheadMain}>
            <h1 id="journal-heading" className={styles.mastheadTitle}>
              <span className={mirror.chromeText}>{t("journalFirst")}</span>
              <span className={mirror.heroItalic}>{t("journalSecond")}</span>
            </h1>

            <div className={styles.mastheadAside}>
              <p>{t("journalLead")}</p>
              <div className={styles.mastheadMetaRow}>
                <span className={styles.mastheadTag}>{editorialCategory(locale, "Materials & Finishes")}</span>
                <span className={styles.mastheadTag}>{t("welding")}</span>
                <span className={styles.mastheadTag}>{t("craftsmanship")}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section
        id="featured-article"
        className={styles.journalFeatureSection}
        aria-label={t("featuredArticle")}
      >
        <div className={mirror.container}>
          {featured ? (
            <Link
              href={`/blog/${featured.slug}`}
              className={styles.featuredArticle}
              onPointerMove={trackCardSheen}
            >
              <div
                className={`${styles.featuredVisual} ${
                  featured.coverImageFit === "contain" ? styles.containVisual : ""
                }`}
              >
                <Image
                  src={featured.coverImage}
                  alt={featured.coverImageAlt}
                  fill
                  priority
                  unoptimized={!canOptimizeImage(featured.coverImage)}
                  sizes="(min-width: 1020px) 52vw, 94vw"
                />
              </div>

              <div className={styles.featuredBody}>
                <div className={styles.featuredTopMeta}>
                  <span className={styles.editorPill}>{t("editorChoice")}</span>
                  <span className={styles.readTimeBadge}>{featured.readTime}</span>
                </div>
                <p className={mirror.caseCat}>{editorialCategory(locale, featured.category)}</p>
                <h2 className={styles.featuredTitle}>{featured.title}</h2>
                <p className={styles.featuredExcerpt}>{featured.excerpt}</p>
                <div className={styles.featuredFoot}>
                  <time dateTime={featured.publishedAt}>{featured.publishedLabel}</time>
                  <span className={mirror.inlineLink}>
                    {t("readArticle")} <ArrowUpRight size={16} aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          ) : (
            <ArchiveState type="articles" />
          )}
        </div>
      </section>

      {remainingAll.length > 0 && (
        <section
          id="journal-archive"
          className={styles.archiveSection}
          aria-labelledby="reading-heading"
        >
          <div className={mirror.container}>
            <div className={styles.archiveBar}>
              <div>
                <p className={mirror.eyebrow}>
                  <BookOpen size={13} aria-hidden="true" /> {t("further")}
                </p>
                <h2 id="reading-heading" className={mirror.sectionTitle}>
                  {t("notes")}{" "}
                  <span className={mirror.displayItalic}>{t("guides")}</span>
                </h2>
                <p className={styles.archiveCount}>
                  {t("articleCount", String(articles.length).padStart(2, "0"))}
                </p>
              </div>

              {categories.length > 0 && (
                <div
                  className={mirror.filterGroup}
                  role="group"
                  aria-label={t("filterArticles")}
                >
                  {categories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={selectedCategory === category}
                      className={`${mirror.pillTab} ${
                        selectedCategory === category ? mirror.pillTabActive : ""
                      }`}
                      onClick={() => setSelectedCategory(category)}
                    >
                      {editorialCategory(locale, category)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.journalList}>
              {remaining.map((article) => (
                <Link
                  key={article.id}
                  href={`/blog/${article.slug}`}
                  className={styles.journalRow}
                  onPointerMove={trackCardSheen}
                >
                  <div className={styles.rowDateCol}>
                    <time dateTime={article.publishedAt}>{article.publishedLabel}</time>
                    <span>{article.readTime}</span>
                  </div>

                  <div className={styles.rowCopyCol}>
                    <p className={mirror.caseCat}>{editorialCategory(locale, article.category)}</p>
                    <h3>{article.title}</h3>
                    <p>{article.excerpt}</p>
                    <span className={mirror.inlineLink}>
                      {t("readArticle")} <ArrowUpRight size={15} aria-hidden="true" />
                    </span>
                  </div>

                  <div
                    className={`${styles.rowThumb} ${
                      article.coverImageFit === "contain" ? styles.containVisual : ""
                    }`}
                  >
                    <Image
                      src={article.coverImage}
                      alt={article.coverImageAlt}
                      fill
                      unoptimized={!canOptimizeImage(article.coverImage)}
                      sizes="(min-width: 1020px) 260px, (min-width: 681px) 210px, 92vw"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <aside className={styles.lensSection} aria-label={t("topics")}>
        <div className={mirror.container}>
          <div className={mirror.sectionHeader}>
            <div>
              <p className={mirror.eyebrow}>{t("editorialLens")}</p>
              <h2 className={mirror.sectionTitle}>
                {t("topicsFirst")} <span className={mirror.displayItalic}>{t("topicsSecond")}</span>
              </h2>
            </div>
          </div>
          <div className={styles.lensGrid}>
            {EDITORIAL_TOPICS.map((topic) => (
              <div key={topic.num} className={styles.lensCard}>
                <span className={styles.lensNum}>{topic.num}</span>
                <h3>{t(topic.title)}</h3>
                <p>{t(topic.description)}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
