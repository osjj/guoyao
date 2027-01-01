import { capabilityPhoto } from "@/i18n/capabilities";
import type { Locale } from "@/i18n/routing";
import { sampleCopy } from "@/i18n/samples";

const photos = {
  satin: "satin-column-seam",
  champagne: "champagne-fluted-end-pod",
  hammered: "hammered-brass-mitre",
  fluted: "fluted-brass-counter",
  bronze: "lit-bronze-display-vitrine",
  silver: "satin-island-base-detail",
  handrail: "brushed-handrail-scroll",
} as const;

export type FinishId = keyof typeof photos;

export function samplesPage(locale: Locale) {
  const { swatches, questions, ...page } = sampleCopy[locale];
  return {
    ...page,
    slug: "samples" as const,
    heroImage: capabilityPhoto(locale, photos.hammered),
    swatches: (Object.keys(photos) as FinishId[]).map((id) => {
      const [name, material, application, check] = swatches[id];
      return { id, name, material, application, check, photo: capabilityPhoto(locale, photos[id]) };
    }),
    buyerFaqs: questions.map(([question, answer]) => ({ question, answer })),
  };
}

export type SamplesPageData = ReturnType<typeof samplesPage>;
