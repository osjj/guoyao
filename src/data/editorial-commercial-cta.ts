import type { EditorialKind } from "@/lib/editorial-seo";
import type { Locale } from "@/i18n/routing";
import { SALES_WHATSAPP } from "@/lib/inquiries";
import { capabilityPath } from "./capabilities";
import { SPECIALIZED_SLUGS } from "./commercial-paths";

export type EditorialCommercialCtaConfig = {
  eyebrow: string;
  heading: string;
  description: string;
  dfmLabel: string;
  sampleLabel: string;
  whatsappLabel: string;
  whatsappHref: string;
  capabilityHref?: string;
  capabilityLabel?: string;
  inquirySubject: string;
};

type CustomPageCta = {
  heading: string;
  description: string;
  capabilityHref: string;
  capabilityLabel: string;
  whatsappPrompt: string;
  inquirySubject: string;
};

const topPageCtas: Record<string, CustomPageCta> = {
  "blog/escalator-cladding-soffit-metal-panels-design-fabrication-guide": {
    heading: "Planning an escalator cladding or curved soffit package?",
    description:
      "Send your truss clearances, elevation drawings or finish references for a free DFM review, or request brushed, fluted and PVD finish samples before tender.",
    capabilityHref: capabilityPath(SPECIALIZED_SLUGS.escalator),
    capabilityLabel: "Escalator Cladding & Soffits",
    whatsappPrompt: "Hi Guoyao Metal, I'm reading your Escalator Cladding & Soffit Guide and would like a free DFM review or finish samples.",
    inquirySubject: "Escalator Cladding & Soffit Panels",
  },
  "case-studies/curved-fluted-escalator-atrium-cladding": {
    heading: "Need double-curved fluted escalator casings with 1:1 trial-fit?",
    description:
      "Share your atrium escalator layout for a free DFM & panelization check, or request champagne-bronze fluted and PVD stainless finish coupons from our Guangzhou workshop.",
    capabilityHref: capabilityPath(SPECIALIZED_SLUGS.escalator),
    capabilityLabel: "Escalator Cladding & Soffits",
    whatsappPrompt: "Hi Guoyao Metal, I saw your Fluted Escalator Cladding case study and would like to discuss DFM review or finish samples.",
    inquirySubject: "Double-Curved Fluted Escalator Cladding",
  },
  "blog/v-grooving-sharp-edge-bending-stainless-steel-architectural-panels": {
    heading: "Specifying crisp V-grooved stainless steel panels?",
    description:
      "Send storefront, elevator portal or hotel column details for a free DFM bend-allowance & seam review, or request V-grooved 304/316L and PVD finish samples.",
    capabilityHref: capabilityPath(SPECIALIZED_SLUGS.columns),
    capabilityLabel: "Column Covers & Elevator Portals",
    whatsappPrompt: "Hi Guoyao Metal, I'm reading your V-Grooving Stainless Steel Guide and would like a DFM check or finish samples.",
    inquirySubject: "V-Grooved Stainless Steel Panels",
  },
  "case-studies/backlit-fluted-metal-boutique-facade": {
    heading: "Designing a hotspot-free backlit metal storefront?",
    description:
      "Share elevation drawings or lighting cavity depths for a free DFM & subframe review, or request fluted metal and PVD finish samples for designer sign-off.",
    capabilityHref: "/capabilities/storefront-facades",
    capabilityLabel: "Storefront & Facade Capabilities",
    whatsappPrompt: "Hi Guoyao Metal, I viewed your Backlit Fluted Facade case study and would like a free DFM review or samples.",
    inquirySubject: "Backlit Fluted Metal Storefront Facade",
  },
  "blog/backlit-metal-storefront-facades-diffuser-depth-led-uniformity-access": {
    heading: "Validating diffuser depth and LED uniformity before fabrication?",
    description:
      "Send your storefront section or lighting brief for a free DFM & maintenance-access check, or request metal face and PVD finish samples before locking specs.",
    capabilityHref: "/capabilities/storefront-facades",
    capabilityLabel: "Storefront & Facade Capabilities",
    whatsappPrompt: "Hi Guoyao Metal, I'm reading your Backlit Metal Facades Guide and would like a free DFM review or finish samples.",
    inquirySubject: "Backlit Metal Storefront Facades",
  },
  "case-studies/murray-road-column-cladding": {
    heading: "Planning double-curved stainless steel column covers?",
    description:
      "Send column survey dimensions or elevation sections for a free DFM panel-split & 1:1 trial-fit review, or request directional satin 304/316L finish coupons.",
    capabilityHref: capabilityPath(SPECIALIZED_SLUGS.columns),
    capabilityLabel: "Column Covers & Elevator Portals",
    whatsappPrompt: "Hi Guoyao Metal, I viewed your Murray Road Column Cladding case study and would like a free DFM review or finish samples.",
    inquirySubject: "Double-Curved Stainless Steel Column Cladding",
  },
};

export const commercialLabels: Record<Locale, {
  eyebrow: string;
  defaultHeading: string;
  defaultDescription: string;
  dfmLabel: string;
  sampleLabel: string;
  whatsappLabel: string;
  capabilitiesLabel: string;
}> = {
  en: {
    eyebrow: "Engineering & Samples",
    defaultHeading: "Have drawings or finish specs to validate?",
    defaultDescription:
      "Send your CAD/PDF drawings for a free DFM & fabrication feasibility check, or request physical PVD, brushed and textured metal finish samples.",
    dfmLabel: "Free DFM Drawing Review",
    sampleLabel: "Request Finish Sample Box",
    whatsappLabel: "WhatsApp Engineering",
    capabilitiesLabel: "Explore Capabilities",
  },
  fr: {
    eyebrow: "Ingénierie & Échantillons",
    defaultHeading: "Des plans ou finitions à valider avant fabrication ?",
    defaultDescription:
      "Envoyez vos plans CAD/PDF pour une revue DFM gratuite, ou demandez un coffret d’échantillons PVD, inox brossé et laiton.",
    dfmLabel: "Revue DFM gratuite",
    sampleLabel: "Demander des échantillons",
    whatsappLabel: "WhatsApp Ingénierie",
    capabilitiesLabel: "Voir nos capacités",
  },
  es: {
    eyebrow: "Ingeniería y Muestras",
    defaultHeading: "¿Tiene planos o acabados por validar antes de fabricar?",
    defaultDescription:
      "Envíe sus planos CAD/PDF para una revisión DFM gratuita o solicite muestras físicas de acero inox cepillado, latón y PVD.",
    dfmLabel: "Revisión DFM gratuita",
    sampleLabel: "Solicitar caja de muestras",
    whatsappLabel: "WhatsApp Ingeniería",
    capabilitiesLabel: "Ver capacidades",
  },
  ar: {
    eyebrow: "الهندسة والعينات",
    defaultHeading: "هل لديك رسومات أو تشطيبات تحتاج إلى مراجعة قبل التصنيع؟",
    defaultDescription:
      "أرسل رسومات CAD/PDF لمراجعة مجانية لقابلية التصنيع (DFM)، أو اطلب صندوق عينات فعلية من الستانلس ستيل المصقول والنحاس وطلاء PVD.",
    dfmLabel: "مراجعة DFM مجانية",
    sampleLabel: "طلب صندوق عينات التشطيب",
    whatsappLabel: "واتساب الفريق الهندسي",
    capabilitiesLabel: "استكشف القدرات",
  },
  pt: {
    eyebrow: "Engenharia e Amostras",
    defaultHeading: "Tem desenhos ou acabamentos para validar antes da fabricação?",
    defaultDescription:
      "Envie seus desenhos CAD/PDF para uma revisão DFM gratuita ou solicite amostras físicas de aço inox escovado, latão e PVD.",
    dfmLabel: "Revisão DFM gratuita",
    sampleLabel: "Solicitar caixa de amostras",
    whatsappLabel: "WhatsApp Engenharia",
    capabilitiesLabel: "Ver capacidades",
  },
};

export function getEditorialCommercialCta(
  kind: EditorialKind,
  slug: string,
  title: string,
  locale: Locale = "en",
): EditorialCommercialCtaConfig {
  const copy = commercialLabels[locale];
  const custom = topPageCtas[`${kind}/${slug}`];
  const prompt = custom?.whatsappPrompt ?? `Hi Guoyao Metal, I'm reading "${title}" and would like a free DFM review or finish samples.`;

  return {
    eyebrow: copy.eyebrow,
    heading: locale === "en" && custom ? custom.heading : copy.defaultHeading,
    description: locale === "en" && custom ? custom.description : copy.defaultDescription,
    dfmLabel: copy.dfmLabel,
    sampleLabel: copy.sampleLabel,
    whatsappLabel: copy.whatsappLabel,
    whatsappHref: `${SALES_WHATSAPP}?text=${encodeURIComponent(prompt)}`,
    capabilityHref: custom?.capabilityHref ?? "/capabilities",
    capabilityLabel: locale === "en" && custom ? custom.capabilityLabel : copy.capabilitiesLabel,
    inquirySubject: custom?.inquirySubject ?? title,
  };
}
