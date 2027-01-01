import {
  CAPABILITIES,
  CAPABILITIES_OVERVIEW,
  type CapabilityPageData,
  type CapabilityPhoto,
  type CapabilitySlug,
} from "@/data/capabilities";
import type { Locale, TranslatedLocale } from "@/i18n/routing";
import ar from "./ar";
import es from "./es";
import fr from "./fr";
import pt from "./pt";

type Notes = [title: string, detail: string][];

const en = {
  fabrication: "Fabrication capabilities",
  explore: "Explore the capabilities",
  discuss: "Discuss your project",
  scope: "What we fabricate",
  finish: "Choose a finish at project scale",
  finishNotes: [
    ["Directional satin", "Set the brush direction on the elevation and check it across curved panels and dressed seams."],
    ["Mirror polish", "Inspect a formed sample from real viewing positions. Reflections reveal distortion that a flat swatch can hide."],
    ["Textured and coloured metal", "Compare hammered brass, fluted profiles and PVD colour on formed samples under the specified lighting."],
  ] satisfies Notes,
  process: "From workshop fit to dispatch",
  steps: [
    ["Agree the interfaces", "Identify the supports, services, finish boundaries and site dimensions on the drawings before dividing the assembly into pieces."],
    ["Review the 1:1 trial", "Agree which bay, run or transition to assemble at full scale. Check the junctions, service access and visible surfaces with the trial in its working position."],
    ["Plan the crates", "Set package limits against the access route and lifting plan. Use the assembly sequence to agree piece labels, surface protection and crate contents."],
  ] satisfies Notes,
  brief: "Discuss your fabrication brief",
  back: "All capabilities",
  assembly: "Typical assemblies",
  alloys: "Base alloys",
  finishes: "Finish systems",
  verification: "Verification standard",
  fullImage: "View full image",
  projects: "Published case studies",
  faq: "Questions before you specify",
  reading: "Related technical reading",
  share: "Share your project drawings",
  review: "Send the scope, finish references and key site constraints so we can review the work with you.",
  enquiry: "Start a project enquiry",
};

type Service = Pick<CapabilityPageData,
  "seoTitle" | "seoDescription" | "h1" | "lead" | "navTitle" | "eyebrow" |
  "scopeTitle" | "scopeMatrix" | "engineeringTitle" | "proofTitle" | "inquiryProductName"
> & {
  highlights: Notes;
  questions: [question: string, answer: string][];
  groups: [title: string, description: string][];
  photos: Record<string, [alt: string, caption: string]>;
};

export type CapabilityTranslation = {
  ui: typeof en;
  overview: Pick<Service, "seoTitle" | "seoDescription" | "h1" | "lead" | "inquiryProductName"> & {
    alt: string;
    caption: string;
  };
  escalator: NonNullable<CapabilityPageData["workshopProofGallery"][number]["inquiry"]>;
  services: Record<CapabilitySlug, Service>;
};

const translations: Record<TranslatedLocale, CapabilityTranslation> = { ar, es, fr, pt };

function photoKey(image: CapabilityPhoto) {
  return image.src.slice(image.src.lastIndexOf("/") + 1, -".webp".length);
}

// Sample and specialist pages use the same approved photographs and translated captions.
const photographs = new Map(CAPABILITIES.flatMap(({ slug, workshopProofGallery }) =>
  workshopProofGallery.flatMap(({ photos }) => photos.map((image) => [photoKey(image), { slug, image }] as const)),
));

export function capabilityPhoto(locale: Locale, key: string): CapabilityPhoto {
  const entry = photographs.get(key);
  if (!entry) throw new Error(`Unknown capability photo: ${key}`);
  const { image, slug } = entry;
  if (locale === "en") return image;
  const [alt, caption] = translations[locale].services[slug].photos[key];
  return { ...image, alt, caption };
}

export function capabilityLabels(locale: Locale) {
  return locale === "en" ? en : translations[locale].ui;
}

export function capabilityOverview(locale: Locale) {
  if (locale === "en") return CAPABILITIES_OVERVIEW;
  const { alt, caption, ...copy } = translations[locale].overview;
  return { ...copy, heroImage: { ...CAPABILITIES_OVERVIEW.heroImage, alt, caption } };
}

// Keep the archive category, links, file paths, dimensions and ordering in the source data.
export function localizedCapability(locale: Locale, source: CapabilityPageData): CapabilityPageData {
  if (locale === "en") return source;
  const { services, escalator } = translations[locale];
  const { highlights, questions, groups, photos, ...copy } = services[source.slug];

  function photo(image: CapabilityPhoto) {
    const [alt, caption] = photos[photoKey(image)] ?? [image.alt, image.caption];
    return { ...image, alt, caption };
  }

  return {
    ...source,
    ...copy,
    heroImage: photo(source.heroImage),
    engineeringHighlights: highlights.map(([title, detail]) => ({ title, detail })),
    buyerFaqs: questions.map(([question, answer]) => ({ question, answer })),
    workshopProofGallery: source.workshopProofGallery.map((group, index) => {
      const [title, description] = groups[index] ?? [group.title, group.description];
      return {
        title, description,
        photos: group.photos.map(photo),
        ...(group.inquiry && { inquiry: escalator }),
      };
    }),
  };
}
