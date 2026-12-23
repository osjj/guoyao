"use client";

import { SiteLink as Link, useLocale } from "./locale-provider";
import { unlocalizedPath } from "@/i18n/routing";
import { commonText } from "@/i18n/common";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { BRIEF_CHECKLIST } from "@/data/homepage-redesign-data";
import { COMPANY_NAME, SALES_EMAIL } from "@/lib/site-identity";
import { CapabilityFooterLinks } from "./capability-footer-links";
import { InquiryButton } from "./inquiry-contact";
import { EmberField } from "./home-styles/style-10-liquid-effects";
import { FoldedAlloyCanvas } from "./home-styles/style-13-folded-alloy-canvas";
import mirror from "./home-styles/style-10-liquid.module.css";
import alloyStyles from "./home-styles/style-13-folded-alloy.module.css";

export function SiteFooter() {
  const locale = useLocale();
  const pathname = unlocalizedPath(usePathname());
  const t = (source: string) => commonText(locale, source);
  if (pathname === "/" || pathname === "/about") return null;

  return (
    <footer className={mirror.footer} aria-labelledby="site-footer-brief-title">
      <div className={`${mirror.footerCanvasWrap} ${alloyStyles.footerStage}`}>
        <FoldedAlloyCanvas
          className={`${mirror.liquidCanvas} ${alloyStyles.canvas} ${alloyStyles.footerCanvas}`}
          placement="footer"
        />
        <EmberField className={mirror.emberCanvas} density={18} />
        <div className={alloyStyles.footerShade} aria-hidden="true" />
      </div>

      <div className={`${mirror.container} ${mirror.footerInner}`}>
        <div className={mirror.footerCard}>
          <div className={mirror.footerMain}>
            <p className={mirror.eyebrow}>{t("Start a Fabrication Brief")}</p>
            <h2 id="site-footer-brief-title">
              {t("Send your drawings.")} <span className={mirror.displayItalic}>{t("We’ll shape the alloy.")}</span>
            </h2>
            <p className={mirror.footerLead}>
              {t("Share architectural plans, surface samples, or concept Rhino models with our Guangzhou engineering team for technical feasibility review and sample quoting.")}
            </p>
            <div className={mirror.heroActions}>
              <InquiryButton className={mirror.moltenCtaLg}>
                {t("Discuss Your Project")} <ArrowUpRight size={17} aria-hidden="true" />
              </InquiryButton>
              <a href={`mailto:${SALES_EMAIL}`} className={mirror.outlineCta}>
                {SALES_EMAIL}
              </a>
            </div>
          </div>

          <div className={mirror.checklistBox}>
            <h3>{t("Recommended Brief Package")}</h3>
            <ul>
              {BRIEF_CHECKLIST.map((item) => (
                <li key={item.num}>
                  <span>{item.num}</span>
                  <p>{t(item.label)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={`${mirror.footerBottom} ${alloyStyles.footerBottom}`}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap" }}>
            <a href="#main-content" className={mirror.brand} dir="ltr" aria-label={t("Guoyao Metal, back to top")}>
              <span className={mirror.brandOrb} aria-hidden="true" />
              <span>GUOYAO</span>
              <span className={mirror.brandSub}>METAL</span>
            </a>
            <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{COMPANY_NAME}</span>
          </div>
          <nav
            className={`${mirror.footerLinks} ${alloyStyles.footerLinks}`}
            aria-label={t("Footer navigation")}
          >
            <Link href="/">{t("Home")}</Link>
            <Link href="/case-studies">{t("Case Studies")}</Link>
            <Link href="/blog">{t("Technical Journal")}</Link>
            <Link href="/about">{t("About Guoyao")}</Link>
            <a href="#main-content">{t("Back to top")} ↑</a>
          </nav>
          <CapabilityFooterLinks className={`${mirror.footerLinks} ${alloyStyles.footerLinks} ${alloyStyles.footerCapabilities}`} />
        </div>
      </div>
    </footer>
  );
}
