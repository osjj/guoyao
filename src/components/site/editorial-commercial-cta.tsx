import { ArrowUpRight } from "lucide-react";
import { WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { SiteLink as Link } from "@/components/site/locale-provider";
import { InquiryButton } from "@/components/site/inquiry-contact";
import { getEditorialCommercialCta } from "@/data/editorial-commercial-cta";
import { SAMPLES_PATH } from "@/data/commercial-paths";
import { commonText } from "@/i18n/common";
import type { EditorialKind } from "@/lib/editorial-seo";
import type { Locale } from "@/i18n/routing";
import styles from "./metal-editorial.module.css";

export function EditorialCommercialCta({
  kind,
  slug,
  title,
  locale = "en",
  variant = "band",
  secondaryHref,
  secondaryLabel,
}: {
  kind: EditorialKind;
  slug: string;
  title: string;
  locale?: Locale;
  variant?: "sidebar" | "band";
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  const cta = getEditorialCommercialCta(kind, slug, title, locale);

  if (variant === "sidebar") {
    return (
      <div className={styles.sidebarCta} data-contact-location="editorial_cta">
        <p className={styles.eyebrow}>{cta.eyebrow}</p>
        <p className={styles.sidebarCtaTitle}>{cta.heading}</p>
        <div className={styles.sidebarCtaActions}>
          <InquiryButton
            className={styles.sidebarPrimaryBtn}
            product={{ name: cta.inquirySubject, brief: "dfm-review" }}
          >
            {cta.dfmLabel} <ArrowUpRight size={14} aria-hidden="true" />
          </InquiryButton>
          <InquiryButton
            className={styles.sidebarSecondaryBtn}
            product={{ name: cta.inquirySubject, brief: "finish-samples" }}
          >
            {cta.sampleLabel} <ArrowUpRight size={14} aria-hidden="true" />
          </InquiryButton>
          <a
            href={cta.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.sidebarWhatsappLink}
          >
            <WhatsappLogo size={15} weight="regular" aria-hidden="true" />
            {cta.whatsappLabel}
          </a>
        </div>
      </div>
    );
  }

  return (
    <footer className={styles.readingEnd} id="article-inquiry" data-contact-location="editorial_cta">
      <div className={`${styles.container} ${styles.readingEndInner}`}>
        <div className={styles.readingEndCopy}>
          <p className={styles.eyebrow}>{cta.eyebrow}</p>
          <h2 className={styles.readingEndTitle}>{cta.heading}</h2>
          <span>{cta.description}</span>
        </div>
        <div className={styles.readingEndActions}>
          <InquiryButton
            className={styles.moltenCta}
            product={{ name: cta.inquirySubject, brief: "dfm-review" }}
          >
            {cta.dfmLabel} <ArrowUpRight size={16} aria-hidden="true" />
          </InquiryButton>
          <InquiryButton
            className={styles.outlineBtn}
            product={{ name: cta.inquirySubject, brief: "finish-samples" }}
          >
            {cta.sampleLabel} <ArrowUpRight size={16} aria-hidden="true" />
          </InquiryButton>
          <a
            href={cta.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.outlineBtn}
          >
            <WhatsappLogo size={16} weight="regular" aria-hidden="true" />
            {cta.whatsappLabel}
          </a>
          {cta.capabilityHref && cta.capabilityLabel && (
            <Link href={cta.capabilityHref} className={styles.textLink}>
              {cta.capabilityLabel} <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
          <Link href={SAMPLES_PATH} className={styles.textLink}>
            {commonText(locale, "Finish samples")} <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          {secondaryHref && secondaryLabel && (
            <Link href={secondaryHref} className={styles.outlineBtn}>
              {secondaryLabel} <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
