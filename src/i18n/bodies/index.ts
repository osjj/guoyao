import type { Locale } from "../routing";

export type BodyFields = Record<string, Record<Locale, string>>;

// Only published CMS revisions with a complete set of translations belong here.
export const bodies: Record<string, { updatedAt: string; load: () => Promise<BodyFields> }> = {
  "blog/architectural-metal-finishes-brushed-mirror-hammered-pvd-guide": {
    updatedAt: "2026-12-17T02:52:55.874Z",
    load: () => import("./architectural-metal-finishes-brushed-mirror-hammered-pvd-guide.json").then((m) => m.default),
  },
  "blog/architectural-storefront-subframes-datums-glazing-tolerances": {
    updatedAt: "2026-12-16T15:00:04.940Z",
    load: () => import("./architectural-storefront-subframes-datums-glazing-tolerances.json").then((m) => m.default),
  },
  "blog/backlit-metal-storefront-facades-diffuser-depth-led-uniformity-access": {
    updatedAt: "2026-12-16T13:17:35.243Z",
    load: () => import("./backlit-metal-storefront-facades-diffuser-depth-led-uniformity-access.json").then((m) => m.default),
  },
  "blog/brushed-brass-vs-pvd-champagne-stainless-steel-commercial-interiors": {
    updatedAt: "2026-12-09T10:12:50.039Z",
    load: () => import("./brushed-brass-vs-pvd-champagne-stainless-steel-commercial-interiors.json").then((m) => m.default),
  },
  "blog/escalator-cladding-soffit-metal-panels-design-fabrication-guide": {
    updatedAt: "2026-12-17T02:52:56.053Z",
    load: () => import("./escalator-cladding-soffit-metal-panels-design-fabrication-guide.json").then((m) => m.default),
  },
  "blog/how-to-prepare-rfq-package-custom-architectural-metalwork": {
    updatedAt: "2026-11-27T14:02:22.355Z",
    load: () => import("./how-to-prepare-rfq-package-custom-architectural-metalwork.json").then((m) => m.default),
  },
  "blog/luxury-metalwork-requirements-designers-owners": {
    updatedAt: "2026-10-21T08:14:47.134Z",
    load: () => import("./luxury-metalwork-requirements-designers-owners.json").then((m) => m.default),
  },
  "blog/metalwork-assembly-fit-out-process-and-quality-control": {
    updatedAt: "2026-11-27T14:02:22.355Z",
    load: () => import("./metalwork-assembly-fit-out-process-and-quality-control.json").then((m) => m.default),
  },
  "blog/metalwork-cutting-fabrication-process-and-quality-control": {
    updatedAt: "2026-11-21T04:38:20.198Z",
    load: () => import("./metalwork-cutting-fabrication-process-and-quality-control.json").then((m) => m.default),
  },
  "blog/metalwork-raw-material-screening-process-and-quality-control": {
    updatedAt: "2026-10-21T08:11:28.253Z",
    load: () => import("./metalwork-raw-material-screening-process-and-quality-control.json").then((m) => m.default),
  },
  "blog/metalwork-welding-process-and-quality-control": {
    updatedAt: "2026-11-27T14:02:22.355Z",
    load: () => import("./metalwork-welding-process-and-quality-control.json").then((m) => m.default),
  },
  "blog/stainless-steel-304-vs-316l-brass-bronze-commercial-projects": {
    updatedAt: "2026-11-27T14:02:22.355Z",
    load: () => import("./stainless-steel-304-vs-316l-brass-bronze-commercial-projects.json").then((m) => m.default),
  },
  "blog/stainless-steel-column-covers-panel-splits-reveal-joints-site-measurements": {
    updatedAt: "2026-12-17T02:52:52.505Z",
    load: () => import("./stainless-steel-column-covers-panel-splits-reveal-joints-site-measurements.json").then((m) => m.default),
  },
  "blog/v-grooving-sharp-edge-bending-stainless-steel-architectural-panels": {
    updatedAt: "2026-12-09T10:12:50.039Z",
    load: () => import("./v-grooving-sharp-edge-bending-stainless-steel-architectural-panels.json").then((m) => m.default),
  },
  "blog/why-1-to-1-factory-trial-assembly-matters-curved-metalwork": {
    updatedAt: "2026-11-27T14:02:22.355Z",
    load: () => import("./why-1-to-1-factory-trial-assembly-matters-curved-metalwork.json").then((m) => m.default),
  },
  "case-studies/backlit-fluted-metal-boutique-facade": {
    updatedAt: "2026-11-27T06:13:27.704Z",
    load: () => import("./backlit-fluted-metal-boutique-facade.json").then((m) => m.default),
  },
  "case-studies/curved-fluted-escalator-atrium-cladding": {
    updatedAt: "2026-11-27T06:13:27.704Z",
    load: () => import("./curved-fluted-escalator-atrium-cladding.json").then((m) => m.default),
  },
  "case-studies/elliptical-curved-metal-entrance-pavilion": {
    updatedAt: "2026-11-27T06:13:27.704Z",
    load: () => import("./elliptical-curved-metal-entrance-pavilion.json").then((m) => m.default),
  },
  "case-studies/helical-metal-feature-staircase": {
    updatedAt: "2026-11-27T06:13:27.704Z",
    load: () => import("./helical-metal-feature-staircase.json").then((m) => m.default),
  },
  "case-studies/luxury-hotel-lobby-brass-vitrines-ffe": {
    updatedAt: "2026-11-27T06:13:27.704Z",
    load: () => import("./luxury-hotel-lobby-brass-vitrines-ffe.json").then((m) => m.default),
  },
  "case-studies/murray-road-column-cladding": {
    updatedAt: "2026-11-27T06:13:27.704Z",
    load: () => import("./murray-road-column-cladding.json").then((m) => m.default),
  },
};
