"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { WhatsappLogo } from "@phosphor-icons/react";
import type { FinishId, SamplesPageData } from "@/data/samples";
import { inquiryText } from "@/i18n/inquiry";
import { SALES_WHATSAPP } from "@/lib/inquiries";
import { InquiryButton } from "./inquiry-contact";
import { useLocale } from "./locale-provider";
import styles from "./capabilities.module.css";
import samples from "./samples.module.css";

type Swatch = SamplesPageData["swatches"][number];

export function SamplePicker({ swatches, labels, children }: {
  swatches: Swatch[];
  labels: Pick<SamplesPageData, "matrixTitle" | "selectionTitle" | "selectionHint" | "inquiryProductName" | "whatsappPrompt"> & {
    application: string; check: string; sampleLabel: string; fullImage: string;
  };
  children: ReactNode;
}) {
  const locale = useLocale();
  const [selected, setSelected] = useState<FinishId[]>([]);
  const finishes = swatches.filter(({ id }) => selected.includes(id)).map(({ name }) => name);
  const message = [labels.whatsappPrompt, ...finishes.map((name) => `• ${name}`)].join("\n");

  function checkbox({ id, name }: Swatch) {
    return (
      <label className={samples.choice}>
        <input type="checkbox" value={id} checked={selected.includes(id)} onChange={() =>
          setSelected((current) => current.includes(id) ? current.filter((key) => key !== id) : [...current, id])
        } />
        {name}
      </label>
    );
  }

  return <>
    <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="finish-matrix">
      <h2 id="finish-matrix">{labels.matrixTitle}</h2>
      <ul className={samples.matrix}>
        {swatches.map((swatch) => {
          const { id, photo, material, application, check } = swatch;
          return (
            <li key={id}>
              <a href={photo.src} target="_blank" rel="noopener noreferrer" aria-label={`${labels.fullImage} — ${photo.alt}`}>
                <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes="(max-width: 650px) 92vw, 220px" />
              </a>
              <div>{checkbox(swatch)}<p>{material}</p></div>
              <div><span>{labels.application}</span><p>{application}</p></div>
              <div><span>{labels.check}</span><p>{check}</p></div>
            </li>
          );
        })}
      </ul>
    </section>

    {children}

    <section className={`${styles.wrap} ${styles.section} ${samples.request}`} id="sample-box" aria-labelledby="sample-request">
      <h2 id="sample-request">{labels.selectionTitle}</h2>
      <p id="sample-hint">{labels.selectionHint}</p>
      <ul className={samples.chips} aria-describedby="sample-hint">
        {swatches.map((swatch) => <li key={swatch.id}>{checkbox(swatch)}</li>)}
      </ul>
      <div className={styles.actions}>
        <InquiryButton className={styles.action} product={{ name: labels.inquiryProductName, brief: "finish-samples", finishes }}>
          {labels.sampleLabel} <ArrowUpRight size={17} aria-hidden="true" />
        </InquiryButton>
        <a className={styles.outline} href={`${SALES_WHATSAPP}?text=${encodeURIComponent(message)}`}
          target="_blank" rel="noopener noreferrer" data-contact-location="editorial_cta">
          <WhatsappLogo size={19} aria-hidden="true" /> {inquiryText(locale, "Chat on WhatsApp")}
        </a>
      </div>
    </section>
  </>;
}
