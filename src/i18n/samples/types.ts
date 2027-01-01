import type { FinishId } from "@/data/samples";

export type SampleCopy = {
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  h1: string;
  lead: string;
  heroCaption: string;
  matrixTitle: string;
  applicationLabel: string;
  checkLabel: string;
  swatches: Record<FinishId, [name: string, material: string, application: string, check: string]>;
  checksTitle: string;
  checks: [title: string, detail: string][];
  selectionTitle: string;
  selectionHint: string;
  inquiryProductName: string;
  whatsappPrompt: string;
  questions: [question: string, answer: string][];
};
