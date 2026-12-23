"use client";

import { editorial } from "@/i18n/editorial";
import { useLocale } from "./locale-provider";
import { ArrowUpRight } from "lucide-react";
import { InquiryButton } from "./inquiry-contact";
import mirror from "./home-styles/style-10-liquid.module.css";
import styles from "./alloy-subpages.module.css";

export function ArchiveState({
  type,
  unavailable = false,
}: {
  type: "articles" | "projects";
  unavailable?: boolean;
}) {
  const t = editorial(useLocale());
  return (
    <div className={styles.stateCard} role={unavailable ? "status" : undefined}>
      <p className={mirror.eyebrow}>{t(unavailable ? "checkBack" : "chapter")}</p>
      <h2>
        {unavailable
          ? t(type === "articles" ? "journalOffline" : "casesOffline")
          : t(type === "articles" ? "journalSoon" : "casesSoon")}
      </h2>
      <p>{t(unavailable ? "retry" : "pending")}</p>
      <div className={styles.stateActions}>
        <InquiryButton className={mirror.moltenCta}>
          {t("contact")} <ArrowUpRight size={15} aria-hidden="true" />
        </InquiryButton>
      </div>
    </div>
  );
}
