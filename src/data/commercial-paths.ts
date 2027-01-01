// Shared by server content and the client-side analytics allowlist.
export const SAMPLES_PATH = "/samples";

export const SPECIALIZED_SLUGS = {
  escalator: "escalator-cladding-soffit-fabrication",
  columns: "hotel-column-covers-elevator-portals",
  brass: "custom-brass-reception-desks-bar-cladding",
} as const;

export type SpecializedSlug = (typeof SPECIALIZED_SLUGS)[keyof typeof SPECIALIZED_SLUGS];
