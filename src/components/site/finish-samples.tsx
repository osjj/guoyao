import Image from "next/image";
import { ArrowDown, ArrowLeft, ArrowUpRight } from "lucide-react";
import { CAPABILITIES_PATH } from "@/data/capabilities";
import { commercialLabels } from "@/data/editorial-commercial-cta";
import type { SamplesPageData } from "@/data/samples";
import { capabilityLabels } from "@/i18n/capabilities";
import type { Locale } from "@/i18n/routing";
import { BuyerFaq } from "./buyer-faq";
import { InquiryButton } from "./inquiry-contact";
import { SiteLink as Link } from "./locale-provider";
import { SamplePicker } from "./sample-picker";
import alloy from "./alloy-subpages.module.css";
import styles from "./capabilities.module.css";
import samples from "./samples.module.css";

export function FinishSamples({ locale, page }: { locale: Locale; page: SamplesPageData }) {
  const ui = capabilityLabels(locale);
  const { dfmLabel, sampleLabel } = commercialLabels[locale];
  const details = page.swatches.filter(({ id }) => id === "satin" || id === "champagne");

  return (
    <div className={`${alloy.page} ${styles.page}`}>
      <header className={`${styles.wrap} ${styles.hero}`}>
        <div className={styles.heroCopy}>
          <Link className={styles.back} href={CAPABILITIES_PATH}><ArrowLeft size={15} aria-hidden="true" /> {ui.back}</Link>
          <p className={styles.label}>{page.eyebrow}</p>
          <h1>{page.h1}</h1>
          <p className={styles.lead}>{page.lead}</p>
          <div className={styles.actions}>
            <a className={styles.action} href="#sample-box">{sampleLabel} <ArrowDown size={17} aria-hidden="true" /></a>
            <InquiryButton className={styles.outline} product={{ name: page.inquiryProductName, brief: "dfm-review" }}>
              {dfmLabel} <ArrowUpRight size={17} aria-hidden="true" />
            </InquiryButton>
          </div>
        </div>
        <figure className={styles.heroFigure}>
          <div className={samples.triptych}>
            {[page.heroImage, ...details.map(({ photo }) => photo)].map(({ src, alt, width, height }) => (
              <Image key={src} src={src} alt={alt} width={width} height={height} preload sizes="(max-width: 800px) 92vw, 52vw" />
            ))}
          </div>
          <figcaption>{page.heroCaption}</figcaption>
        </figure>
      </header>

      <SamplePicker
        swatches={page.swatches}
        labels={{
          matrixTitle: page.matrixTitle, application: page.applicationLabel, check: page.checkLabel,
          selectionTitle: page.selectionTitle, selectionHint: page.selectionHint, sampleLabel,
          inquiryProductName: page.inquiryProductName, whatsappPrompt: page.whatsappPrompt, fullImage: ui.fullImage,
        }}
      >
        <section className={`${styles.wrap} ${styles.section} ${styles.engineering}`} aria-labelledby="approval-checks">
          <h2 id="approval-checks">{page.checksTitle}</h2>
          <ol className={styles.notes}>
            {page.checks.map(([title, detail]) => (
              <li key={title}><h3>{title}</h3><p>{detail}</p></li>
            ))}
          </ol>
        </section>
      </SamplePicker>

      <BuyerFaq locale={locale} questions={page.buyerFaqs} />
    </div>
  );
}
