import { capabilityLabels } from "@/i18n/capabilities";
import type { Locale } from "@/i18n/routing";
import styles from "./capabilities.module.css";

type Questions = ReadonlyArray<{ question: string; answer: string }>;

export function faqSchema(locale: Locale, questions: Questions) {
  return {
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function BuyerFaq({ locale, questions }: { locale: Locale; questions: Questions }) {
  return (
    <section className={`${styles.wrap} ${styles.section} ${styles.engineering}`} aria-labelledby="buyer-faq">
      <h2 id="buyer-faq">{capabilityLabels(locale).faq}</h2>
      <dl className={styles.faq}>
        {questions.map(({ question, answer }) => (
          <div key={question}><dt>{question}</dt><dd>{answer}</dd></div>
        ))}
      </dl>
    </section>
  );
}
