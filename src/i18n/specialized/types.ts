import type { CapabilityPageData } from "@/data/capabilities";

export type PackageCopy = Pick<CapabilityPageData,
  "navTitle" | "seoTitle" | "seoDescription" | "h1" | "eyebrow" | "lead" |
  "scopeTitle" | "scopeMatrix" | "engineeringTitle" | "proofTitle" | "inquiryProductName"
> & {
  highlights: [title: string, detail: string][];
  galleryTitle: string;
  galleryDescription: string;
  questions: [question: string, answer: string][];
};
