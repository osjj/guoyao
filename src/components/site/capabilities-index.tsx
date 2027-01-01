import Image from "next/image";
import { SiteLink as Link } from "@/components/site/locale-provider";
import type { Locale } from "@/i18n/routing";
import { capabilityLabels, type capabilityOverview } from "@/i18n/capabilities";
import { ArrowUpRight } from "lucide-react";
import { type CapabilityPageData, capabilityPath } from "@/data/capabilities";
import { SAMPLES_PATH } from "@/data/commercial-paths";
import { SPECIALIZED_CAPABILITIES, localizedCapabilityPage } from "@/data/specialized-capabilities";
import { commonText } from "@/i18n/common";
import { InquiryButton } from "./inquiry-contact";
import alloy from "./alloy-subpages.module.css";
import styles from "./capabilities.module.css";

export function CapabilitiesIndex({ locale, overview, capabilities }: {
  locale: Locale;
  overview: ReturnType<typeof capabilityOverview>;
  capabilities: readonly CapabilityPageData[];
}) {
  const ui = capabilityLabels(locale);
  return (
    <div className={`${alloy.page} ${styles.page}`}>
      <header className={`${styles.wrap} ${styles.hero} ${styles.overviewHero}`}>
        <div className={styles.heroCopy}>
          <p className={styles.label}>{ui.fabrication}</p>
          <h1>{overview.h1}</h1>
          <p className={styles.lead}>{overview.lead}</p>
          <div className={styles.actions}>
            <Link className={styles.outline} href="#fabrication-capabilities">{ui.explore}</Link>
            <InquiryButton className={styles.action} product={{ name: overview.inquiryProductName }}>
              {ui.discuss} <ArrowUpRight size={17} aria-hidden="true" />
            </InquiryButton>
          </div>
        </div>
        <figure className={styles.heroFigure}>
          <Image
            src={overview.heroImage.src}
            alt={overview.heroImage.alt}
            width={overview.heroImage.width}
            height={overview.heroImage.height}
            sizes="(max-width: 800px) 92vw, 45vw"
            preload
            fetchPriority="high"
          />
          <figcaption>{overview.heroImage.caption}</figcaption>
        </figure>
      </header>

      <section className={`${styles.wrap} ${styles.section}`} id="fabrication-capabilities" aria-labelledby="fabrication-capabilities-heading">
        <h2 id="fabrication-capabilities-heading">{ui.scope}</h2>
        <div className={styles.indexGrid}>
          {capabilities.map((capability) => (
            <Link className={styles.indexCard} key={capability.slug} href={capabilityPath(capability.slug)}>
              <Image
                src={capability.heroImage.src}
                alt={capability.heroImage.alt}
                width={capability.heroImage.width}
                height={capability.heroImage.height}
                sizes="(max-width: 650px) 92vw, 45vw"
              />
              <div className={styles.cardBody}>
                <div className={styles.cardTitle}>
                  <h3>{capability.navTitle}</h3><ArrowUpRight size={20} aria-hidden="true" />
                </div>
                <p>{capability.lead}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.engineering}`} aria-labelledby="specialized-packages">
        <h2 id="specialized-packages">{commonText(locale, "Focused Fabrication Packages & Finish Samples")}</h2>
        <ul className={styles.articleLinks}>
          {SPECIALIZED_CAPABILITIES.map((source) => (
            <li key={source.slug}>
              <Link href={capabilityPath(source.slug)}>
                {localizedCapabilityPage(locale, source).navTitle} <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </li>
          ))}
          <li><Link href={SAMPLES_PATH}>{commonText(locale, "Finish samples")} <ArrowUpRight size={17} aria-hidden="true" /></Link></li>
        </ul>
      </section>

      <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="choose-a-finish">
        <h2 id="choose-a-finish">{ui.finish}</h2>
        <ul className={styles.notes}>
          {ui.finishNotes.map(([title, detail]) => (
            <li key={title}><h3>{title}</h3><p>{detail}</p></li>
          ))}
        </ul>
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.process}`} aria-labelledby="workshop-and-dispatch">
        <h2 id="workshop-and-dispatch">{ui.process}</h2>
        <ol className={styles.notes}>
          {ui.steps.map(([title, detail]) => (
            <li key={title}><h3>{title}</h3><p>{detail}</p></li>
          ))}
        </ol>
        <InquiryButton className={styles.action} product={{ name: overview.inquiryProductName }}>
          {ui.brief} <ArrowUpRight size={17} aria-hidden="true" />
        </InquiryButton>
      </section>
    </div>
  );
}
