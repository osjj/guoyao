import { capabilityPhoto, localizedCapability } from "@/i18n/capabilities";
import type { Locale } from "@/i18n/routing";
import { brass } from "@/i18n/specialized/brass";
import { columns } from "@/i18n/specialized/columns";
import { escalator } from "@/i18n/specialized/escalator";
import type { PackageCopy } from "@/i18n/specialized/types";
import { CAPABILITIES, type CapabilityPageData } from "./capabilities";
import { SPECIALIZED_SLUGS, type SpecializedSlug } from "./commercial-paths";

const finishes = "architectural-metal-finishes-brushed-mirror-hammered-pvd-guide";
const materials = "stainless-steel-304-vs-316l-brass-bronze-commercial-projects";
const rfq = "how-to-prepare-rfq-package-custom-architectural-metalwork";

const packages = {
  [SPECIALIZED_SLUGS.escalator]: {
    index: 5,
    categoryMatch: "Curved Cladding",
    copy: escalator,
    hero: "atrium-escalator-cladding",
    gallery: ["bare-fluted-escalator-panel", "champagne-fluted-end-pod", "suspended-escalator-trial"],
    relatedBlogSlugs: [
      "escalator-cladding-soffit-metal-panels-design-fabrication-guide",
      "why-1-to-1-factory-trial-assembly-matters-curved-metalwork",
      finishes, rfq,
    ],
  },
  [SPECIALIZED_SLUGS.columns]: {
    index: 6,
    categoryMatch: "Curved Cladding",
    copy: columns,
    hero: "full-height-column-light-check",
    gallery: ["column-ring-subframe", "satin-column-seam", "facade-subframe-junction"],
    relatedBlogSlugs: [
      "stainless-steel-column-covers-panel-splits-reveal-joints-site-measurements",
      "v-grooving-sharp-edge-bending-stainless-steel-architectural-panels",
      materials, rfq,
    ],
  },
  [SPECIALIZED_SLUGS.brass]: {
    index: 7,
    categoryMatch: "Display Vitrines & FF&E",
    copy: brass,
    hero: "fluted-brass-counter",
    gallery: ["fluted-counter-recess", "hammered-brass-mitre", "lit-hammered-brass-vitrine", "satin-metal-display-island"],
    relatedBlogSlugs: [
      "brushed-brass-vs-pvd-champagne-stainless-steel-commercial-interiors",
      finishes, materials, rfq,
    ],
  },
} as const;

type SpecializedCapability = CapabilityPageData<SpecializedSlug> & { specialized: true };
export type AnyCapability = CapabilityPageData | SpecializedCapability;

function specializedPage(locale: Locale, slug: SpecializedSlug): SpecializedCapability {
  const { index, categoryMatch, copy, hero, gallery, relatedBlogSlugs } = packages[slug];
  const { highlights, questions, galleryTitle, galleryDescription, ...page }: PackageCopy = copy[locale];
  return {
    ...page, slug, index, categoryMatch, relatedBlogSlugs, specialized: true,
    heroImage: capabilityPhoto(locale, hero),
    engineeringHighlights: highlights.map(([title, detail]) => ({ title, detail })),
    workshopProofGallery: [{
      title: galleryTitle,
      description: galleryDescription,
      photos: gallery.map((key) => capabilityPhoto(locale, key)),
    }],
    buyerFaqs: questions.map(([question, answer]) => ({ question, answer })),
  };
}

export const SPECIALIZED_CAPABILITIES = Object.values(SPECIALIZED_SLUGS).map((slug) => specializedPage("en", slug));
export const ALL_CAPABILITIES = [...CAPABILITIES, ...SPECIALIZED_CAPABILITIES];

export function localizedCapabilityPage(locale: Locale, source: AnyCapability): AnyCapability {
  if (locale === "en") return source;
  return "specialized" in source ? specializedPage(locale, source.slug) : localizedCapability(locale, source);
}
