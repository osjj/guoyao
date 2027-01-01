import Image from "next/image";
import { SiteLink as Link } from "@/components/site/locale-provider";
import type { Locale } from "@/i18n/routing";
import { capabilityLabels } from "@/i18n/capabilities";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { CAPABILITIES_PATH } from "@/data/capabilities";
import { SAMPLES_PATH } from "@/data/commercial-paths";
import { commercialLabels } from "@/data/editorial-commercial-cta";
import type { AnyCapability } from "@/data/specialized-capabilities";
import type { PublicCaseStudySummary } from "@/lib/public-case-studies";
import type { PublicBlogPostSummary } from "@/lib/public-blog";
import { canOptimizeImage } from "@/lib/image-optimization";
import { InquiryButton } from "./inquiry-contact";
import { BuyerFaq } from "./buyer-faq";
import alloy from "./alloy-subpages.module.css";
import styles from "./capabilities.module.css";

export function CapabilityDetail({
  locale,
  capability,
  caseStudies,
  articles,
}: {
  locale: Locale;
  capability: AnyCapability;
  caseStudies: readonly PublicCaseStudySummary[];
  articles: readonly PublicBlogPostSummary[];
}) {
  const ui = capabilityLabels(locale);
  const { heroImage } = capability;
  const inquiry = { name: capability.inquiryProductName };
  const specialized = "specialized" in capability;
  const { dfmLabel, sampleLabel } = commercialLabels[locale];
  const actions = specialized && (
    <div className={styles.actions}>
      <InquiryButton className={styles.action} product={{ ...inquiry, brief: "dfm-review" }}>
        {dfmLabel} <ArrowUpRight size={17} aria-hidden="true" />
      </InquiryButton>
      <Link href={SAMPLES_PATH} className={styles.outline}>{sampleLabel}</Link>
    </div>
  );

  return (
    <div className={`${alloy.page} ${styles.page}`}>
      <header className={`${styles.wrap} ${styles.hero}`} data-specialized={specialized || undefined}>
        <div className={styles.heroCopy}>
          <Link className={styles.back} href={CAPABILITIES_PATH}><ArrowLeft size={15} aria-hidden="true" /> {ui.back}</Link>
          <p className={styles.label}>{capability.eyebrow}</p>
          <h1>{capability.h1}</h1>
          <p className={styles.lead}>{capability.lead}</p>
          {actions || <InquiryButton className={styles.action} product={inquiry}>
            {ui.discuss} <ArrowUpRight size={17} aria-hidden="true" />
          </InquiryButton>}
        </div>
        <figure className={styles.heroFigure}>
          <Image
            src={heroImage.src}
            alt={heroImage.alt}
            width={heroImage.width}
            height={heroImage.height}
            sizes="(max-width: 800px) 92vw, 52vw"
            preload
            fetchPriority="high"
          />
          <figcaption>{heroImage.caption}</figcaption>
        </figure>
      </header>

      <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="specification-scope">
        <h2 id="specification-scope">{capability.scopeTitle}</h2>
        <div className={styles.tableRegion} role="region" aria-labelledby="specification-scope" tabIndex={0}>
          <table>
            <thead><tr>
              <th scope="col">{ui.assembly}</th>
              <th scope="col">{ui.alloys}</th>
              <th scope="col">{ui.finishes}</th>
              <th scope="col">{ui.verification}</th>
            </tr></thead>
            <tbody>
              {capability.scopeMatrix.map(([assembly, alloy, finish, verification]) => (
                <tr key={assembly}>
                  <th scope="row">{assembly}</th><td>{alloy}</td><td>{finish}</td><td>{verification}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.engineering}`} aria-labelledby="engineering-checks">
        <h2 id="engineering-checks">{capability.engineeringTitle}</h2>
        <ul className={styles.notes}>
          {capability.engineeringHighlights.map(({ title, detail }) => (
            <li key={title}><h3>{title}</h3><p>{detail}</p></li>
          ))}
        </ul>
      </section>

      <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="workshop-evidence">
        <h2 id="workshop-evidence">{capability.proofTitle}</h2>
        {capability.workshopProofGallery.map(({ title, description, photos, inquiry: galleryInquiry }) => (
          <div className={styles.proofGroup} key={title}>
            <div className={styles.groupHead}><h3>{title}</h3><p>{description}</p></div>
            <div className={styles.gallery} data-pairs={specialized && photos.length === 4 ? true : undefined}>
              {photos.map(({ src, alt, caption, width, height }) => (
                <figure key={src}>
                  <Link href={src} target="_blank" rel="noopener noreferrer" aria-label={`${ui.fullImage} — ${alt}`}>
                    <Image src={src} alt={alt} width={width} height={height} sizes={specialized && photos.length === 4
                      ? "(max-width: 650px) 92vw, 45vw"
                      : "(max-width: 650px) 92vw, (max-width: 950px) 45vw, 30vw"} />
                  </Link>
                  <figcaption>{caption}</figcaption>
                </figure>
              ))}
              {galleryInquiry && (
                <div className={styles.galleryInquiry}>
                  <h4>{galleryInquiry.title}</h4>
                  <p>{galleryInquiry.detail}</p>
                  <InquiryButton className={styles.action} product={{ name: galleryInquiry.productName }}>
                    {galleryInquiry.label} <ArrowUpRight size={17} aria-hidden="true" />
                  </InquiryButton>
                </div>
              )}
            </div>
          </div>
        ))}
      </section>

      {caseStudies.length > 0 && (
        <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="related-projects">
          <h2 id="related-projects">{ui.projects}</h2>
          <div className={styles.relatedProjects}>
            {caseStudies.map((study) => (
              <Link key={study.slug} className={styles.projectCard} href={`/case-studies/${study.slug}`}>
                {!specialized && study.coverImage && (
                  <div className={styles.projectImage}>
                    <Image
                      src={study.coverImage}
                      alt={study.coverImageAlt || study.title}
                      fill
                      unoptimized={!canOptimizeImage(study.coverImage)}
                      sizes="(max-width: 650px) 92vw, 44vw"
                    />
                  </div>
                )}
                <div className={styles.cardBody}>
                  <div className={styles.cardTitle}><h3>{study.title}</h3><ArrowUpRight size={17} aria-hidden="true" /></div>
                  <p>{study.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <BuyerFaq locale={locale} questions={capability.buyerFaqs} />

      {articles.length > 0 && (
        <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="related-reading">
          <h2 id="related-reading">{ui.reading}</h2>
          <ul className={styles.articleLinks}>
            {articles.map((article) => (
              <li key={article.slug}><Link href={`/blog/${article.slug}`}>{article.title} <ArrowUpRight size={16} aria-hidden="true" /></Link></li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${styles.wrap} ${styles.section} ${styles.closing}`} aria-labelledby="capability-inquiry">
        <div><h2 id="capability-inquiry">{ui.share}</h2><p>{ui.review}</p></div>
        {actions || <InquiryButton className={styles.action} product={inquiry}>
          {ui.enquiry} <ArrowUpRight size={17} aria-hidden="true" />
        </InquiryButton>}
      </section>
    </div>
  );
}
