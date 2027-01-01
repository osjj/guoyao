import Image from "next/image";
import { SiteLink as Link } from "@/components/site/locale-provider";
import { localizedPath, type Locale } from "@/i18n/routing";
import { editorial, editorialCategory, editorialDate } from "@/i18n/editorial";
import { editorialMedia } from "@/i18n/editorial-media";
import { commonText } from "@/i18n/common";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { CustomerCaseStudy } from "@/data/shangri-la-case-study";
import { getCaseSectionImages, getCaseVideoSectionId } from "@/lib/case-study-content";
import { SITE_NAME } from "@/lib/site-identity";
import { getSiteUrl } from "@/lib/site-url";
import { canOptimizeImage } from "@/lib/image-optimization";
import { CaseStudyImageGallery } from "./case-study-image-gallery";
import { CaseStudyVideoPlayer } from "./case-study-video";
import { EditorialCommercialCta } from "./editorial-commercial-cta";
import styles from "./metal-editorial.module.css";
import { caseNotes } from "@/i18n/case-notes";

function CaseReadingNote({ slug, sectionId, locale }: { slug: string; sectionId: string; locale: Locale }) {
  const note = caseNotes[`${slug}/${sectionId}`];
  if (!note) return null;
  const [before, label, after] = note.text[locale];
  return <p>{before}<Link href={note.href}>{label}</Link>{after}</p>;
}

export function MetalCaseStudyArticle({
  study,
  preview = false,
  locale = "en",
  bodyLocale = "en",
}: {
  study: CustomerCaseStudy;
  preview?: boolean;
  locale?: Locale;
  bodyLocale?: Locale;
}) {
  const bodyLanguage = { lang: bodyLocale, dir: bodyLocale === "ar" ? "rtl" : "ltr" };
  const siteUrl = getSiteUrl();
  const t = editorial(locale);
  const casesUrl = siteUrl + localizedPath(locale, "/case-studies");
  const videoLabels = locale === "en" ? undefined : editorialMedia[locale].video;
  const videoSectionId = getCaseVideoSectionId(study.sections);
  let conclusionId = "project-reflections";
  let conclusionSuffix = 2;
  while (study.sections.some((section) => section.id === conclusionId)) {
    conclusionId = `project-reflections-${conclusionSuffix++}`;
  }
  const relatedLinks = study.relatedLinks.filter((link) => {
    try {
      const target = new URL(link.href, siteUrl);
      return !/^\/(products|guides)(\/|$)/.test(target.pathname);
    } catch {
      return false;
    }
  });
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: study.title,
        inLanguage: bodyLocale,
        description: study.excerpt,
        dateModified: study.updatedAt,
        mainEntityOfPage: siteUrl + localizedPath(bodyLocale, `/case-studies/${study.slug}`),
        ...(study.coverImage ? { image: new URL(study.coverImage, siteUrl).href } : {}),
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
          { "@type": "ListItem", position: 2, name: commonText(locale, "Case Studies"), item: casesUrl },
          {
            "@type": "ListItem",
            position: 3,
            name: study.title,
            item: `${casesUrl}/${study.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <article className={`${styles.page} ${preview ? styles.previewShell : ""}`}>
      {!preview && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      )}

      <div className={styles.detailHeroBand}>
        <header className={`${styles.container} ${styles.detailHeader}`}>
          <Link href="/case-studies" className={styles.back}>
            <ArrowLeft size={15} aria-hidden="true" />
            {t("backCases")}
          </Link>
          <p className={styles.eyebrow}>{editorialCategory(locale, study.category)}</p>
          <h1 dir="auto">{study.title}</h1>
          <p className={styles.detailSummary} dir="auto">{study.excerpt}</p>
          <div className={styles.meta}>
            <span>
              {t("author")} <Link href="/about">{SITE_NAME}</Link>
            </span>
            <span>
              {t("updated")}{" "}
              <time dateTime={study.updatedAt}>
                {editorialDate(locale, study.updatedAt)}
              </time>
            </span>
            <span>{t("fabricationRecord")}</span>
          </div>
          {locale !== bodyLocale && <p className={styles.languageNote}>{t("englishProject")}</p>}
        </header>

        {study.coverImage && (
          <div className={styles.container}>
            <div className={styles.detailCover}>
              <Image
                src={study.coverImage}
                alt={study.coverImageAlt || study.title}
                fill
                preload
                fetchPriority="high"
                unoptimized={!canOptimizeImage(study.coverImage)}
                sizes="(min-width: 1440px) 1320px, 92vw"
              />
            </div>
          </div>
        )}
      </div>

      <div className={styles.container}>
        <section className={styles.projectIntro} aria-labelledby="project-overview">
          <div>
            <p className={styles.eyebrow}>{t("brief")}</p>
            <h2 id="project-overview">
              {t("briefFirst")} <span className={styles.displayItalic}>{t("briefSecond")}</span>
            </h2>
          </div>
          <p {...bodyLanguage}>{study.introduction}</p>
        </section>

        {study.stats.length > 0 && (
          <dl className={styles.stats} aria-label={t("atGlance")}>
            {study.stats.map((stat, index) => (
              <div {...bodyLanguage} key={`${stat.label}-${index}`}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className={`${styles.container} ${styles.readingLayout}`}>
        <aside className={styles.contents}>
          <div className={styles.contentsCard}>
            <nav aria-label={t("caseContents")}>
              <p className={styles.eyebrow}>{t("inside")}</p>
              <ol>
                {study.video && (
                  <li>
                    <a href={`#${videoSectionId}`}>{t("video")}</a>
                  </li>
                )}
                {study.sections.map((section, idx) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} {...bodyLanguage}>
                      <span>{String(idx + 1).padStart(2, "0")}</span>
                      {section.navLabel}
                    </a>
                  </li>
                ))}
                <li>
                  <a href={`#${conclusionId}`}>
                    <span>{String(study.sections.length + 1).padStart(2, "0")}</span>
                    {t("reflections")}
                  </a>
                </li>
              </ol>
            </nav>

            {relatedLinks.length > 0 && (
              <nav className={styles.related} aria-label={t("related")}>
                <p className={styles.eyebrow}>{t("related")}</p>
                <ol>
                  {/* Server-rendered keys appear in page scripts. Never append a list index to a URL. */}
                  {relatedLinks.map((link, index) => (
                    <li key={`related-reading-${index}`}>
                      <Link href={link.href} {...bodyLanguage}>
                        {link.label}
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {!preview && (
              <EditorialCommercialCta
                kind="case-studies"
                slug={study.slug}
                title={study.title}
                locale={locale}
                variant="sidebar"
              />
            )}
          </div>
        </aside>

        <div className={styles.prose}>
          {study.video && (
            <section
              id={videoSectionId}
              className={styles.projectSection}
              aria-label={study.video.title}
            >
              <p className={styles.eyebrow}>{t("video")}</p>
              <h2 {...bodyLanguage}>{study.video.title}</h2>
              <CaseStudyVideoPlayer bodyLocale={bodyLocale} video={study.video} locale={locale} labels={videoLabels} />
            </section>
          )}

          {study.sections.map((section, index) => (
            <section {...bodyLanguage} id={section.id} key={section.id} className={styles.projectSection}>
              <p className={styles.eyebrow}>
                {String(index + 1).padStart(2, "0")} · {section.navLabel}
              </p>
              <h2>{section.title}</h2>
              {section.paragraphs.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex}>{paragraph}</p>
              ))}
              <CaseStudyImageGallery bodyLocale={bodyLocale} locale={locale} images={getCaseSectionImages(section)} label={section.title} />
              <CaseReadingNote locale={bodyLocale} slug={study.slug} sectionId={section.id} />
              {section.video && <CaseStudyVideoPlayer bodyLocale={bodyLocale} video={section.video} locale={locale} labels={videoLabels} />}
              {section.points && (
                <ul className={styles.points}>
                  {section.points.map((point, pointIndex) => (
                    <li key={pointIndex}>
                      <h3>{point.title}</h3>
                      <p>{point.text}</p>
                    </li>
                  ))}
                </ul>
              )}
              {section.table && (
                <div className={styles.tableWrap} data-hint={t("scrollTable")}>
                  <table>
                    <caption>{section.table.caption}</caption>
                    <thead>
                      <tr>
                        {section.table.headings.map((heading, headingIndex) => (
                          <th scope="col" key={headingIndex}>
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {row.map((cell, cellIndex) =>
                            cellIndex === 0 ? (
                              <th scope="row" key={cellIndex}>
                                {cell}
                              </th>
                            ) : (
                              <td key={cellIndex}>{cell}</td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}

          <section id={conclusionId} className={styles.projectConclusion}>
            <p className={styles.eyebrow}>{t("reflections")}</p>
            <h2>
              {t("conclusionFirst")} <span className={styles.displayItalic}>{t("conclusionSecond")}</span>
            </h2>
            <p {...bodyLanguage}>{study.conclusion}</p>
          </section>
        </div>
      </div>

      {!preview ? (
        <EditorialCommercialCta
          kind="case-studies"
          slug={study.slug}
          title={study.title}
          locale={locale}
          variant="band"
          secondaryHref="/case-studies"
          secondaryLabel={t("exploreCases")}
        />
      ) : (
        <footer className={styles.readingEnd}>
          <div className={`${styles.container} ${styles.readingEndInner}`}>
            <div>
              <p className={styles.eyebrow}>{t("continue")}</p>
              <span>{t("discover")}</span>
            </div>
            <div className={styles.readingEndActions}>
              <Link href="/case-studies" className={styles.outlineBtn}>
                {t("exploreCases")} <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </footer>
      )}
    </article>
  );
}
