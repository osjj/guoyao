"use client";

import { ArrowUpRight, RotateCcw } from "lucide-react";
import { SiteLink, useLocale } from "./locale-provider";
import styles from "./metal-editorial.module.css";

const messages = {
  en: {
    unavailable: "Temporarily unavailable", error: "We couldn’t load this page.",
    explanation: "A temporary interruption prevented this section from loading. Please try again in a moment or return to the homepage.",
    retry: "Try again", home: "Back to home", missing: "Page not found",
    missingDetail: "We couldn’t find the page at this address.", projects: "Explore case studies",
  },
  fr: {
    unavailable: "Indisponible pour le moment", error: "Impossible de charger cette page.",
    explanation: "Veuillez réessayer dans un instant ou revenir à l’accueil.",
    retry: "Réessayer", home: "Retour à l’accueil", missing: "Page introuvable",
    missingDetail: "Nous n’avons trouvé aucune page à cette adresse.", projects: "Voir les études de cas",
  },
  es: {
    unavailable: "Temporalmente no disponible", error: "No se pudo cargar esta página.",
    explanation: "Inténtelo de nuevo en unos instantes o vuelva a la página de inicio.",
    retry: "Reintentar", home: "Volver al inicio", missing: "Página no encontrada",
    missingDetail: "No encontramos la página que busca en esta dirección.", projects: "Ver casos de estudio",
  },
  ar: {
    unavailable: "غير متاح مؤقتًا", error: "تعذّر تحميل الصفحة.",
    explanation: "حاول مجددًا بعد قليل أو ارجع إلى الصفحة الرئيسية.",
    retry: "إعادة المحاولة", home: "العودة إلى الرئيسية", missing: "الصفحة غير موجودة",
    missingDetail: "لم نعثر على الصفحة المطلوبة في هذا العنوان.", projects: "استكشف دراسات الحالة",
  },
  pt: {
    unavailable: "Temporariamente indisponível", error: "Não foi possível carregar a página.",
    explanation: "Tente novamente em instantes ou volte à página inicial.",
    retry: "Tentar novamente", home: "Voltar ao início", missing: "Página não encontrada",
    missingDetail: "Não encontramos a página neste endereço.", projects: "Ver estudos de caso",
  },
};

export function PageUnavailable({ retry }: { retry?: () => void }) {
  const text = messages[useLocale()];
  return (
    <div className={styles.page}>
      <div className={`${styles.container} ${styles.unavailable}`} role="alert">
        <div className={styles.unavailableCard}>
          <p className={styles.eyebrow}>{retry ? text.unavailable : "404"}</p>
          <h1>{retry ? text.error : text.missing}</h1>
          <p>{retry ? text.explanation : text.missingDetail}</p>
          <div className={styles.unavailableActions}>
            {retry ? (
              <button type="button" className={styles.moltenCta} onClick={retry}>
                <RotateCcw size={15} aria-hidden="true" /> {text.retry}
              </button>
            ) : (
              <SiteLink href="/case-studies" className={styles.moltenCta}>
                {text.projects} <ArrowUpRight size={16} aria-hidden="true" />
              </SiteLink>
            )}
            <SiteLink href="/" className={styles.outlineBtn}>
              {text.home} <ArrowUpRight size={16} aria-hidden="true" />
            </SiteLink>
          </div>
        </div>
      </div>
    </div>
  );
}
