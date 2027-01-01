import type { Locale } from "@/i18n/routing";
import { en } from "./en";
import { ar } from "./ar";
import { es } from "./es";
import { fr } from "./fr";
import { pt } from "./pt";
import type { SampleCopy } from "./types";

export const sampleCopy: Record<Locale, SampleCopy> = { en, fr, es, ar, pt };
