import assert from "node:assert/strict";
import test from "node:test";
import backlitFacade from "../content/case-drafts/backlit-fluted-metal-boutique-facade.meta.json";
import escalator from "../content/case-drafts/curved-fluted-escalator-atrium-cladding.meta.json";
import entrancePavilion from "../content/case-drafts/elliptical-curved-metal-entrance-pavilion.meta.json";
import staircase from "../content/case-drafts/helical-metal-feature-staircase.meta.json";
import hotelLobby from "../content/case-drafts/luxury-hotel-lobby-brass-vitrines-ffe.meta.json";
import columnCladding from "../content/case-drafts/murray-road-column-cladding.meta.json";
import { getEditorialSeo } from "../src/lib/editorial-seo";
import { getEditorialCommercialCta } from "../src/data/editorial-commercial-cta";
import { inquiryMessage } from "../src/lib/inquiries";
import soffit from "../content/drafts/escalator-cladding-soffit-metal-panels-design-fabrication-guide.meta.json";
import finishes from "../content/drafts/brushed-brass-vs-pvd-champagne-stainless-steel-commercial-interiors.meta.json";
import grooving from "../content/drafts/v-grooving-sharp-edge-bending-stainless-steel-architectural-panels.meta.json";
import columnCovers from "../content/drafts/stainless-steel-column-covers-panel-splits-reveal-joints-site-measurements.meta.json";

test("reviewed selection guides keep their agreed SERP titles without the layout suffix", () => {
  for (const draft of [soffit, finishes, grooving, columnCovers]) {
    const seo = getEditorialSeo("blog", draft);
    assert.equal(seo.absoluteTitle, true);
    assert.ok(seo.title.length <= 60 && seo.description.length <= 155);
    assert.equal(getEditorialSeo("blog", { ...draft, title: "Revised guide" }).absoluteTitle, undefined);
  }
});

const reviewedCases = [
  [backlitFacade, "Backlit Fluted Metal Facade | No-Hotspot LED Case Study"],
  [escalator, "Fluted Metal Escalator Cladding | 1:1 Trial-Fit Case"],
  [entrancePavilion, "Elliptical Curved Metal Retail Entrance Pavilion"],
  [staircase, "Helical Metal Feature Staircase & Balustrade"],
  [hotelLobby, "Hotel Lobby Brass Display Vitrines & FF&E"],
  [columnCladding, "Curved Stainless Steel Column Cladding | 1:1 Mock-Up"],
] as const;

for (const [{ slug, title, excerpt }, expectedTitle] of reviewedCases) {
  test(`reviewed case metadata is concise for ${slug}`, () => {
    const source = { slug, title, excerpt };
    const metadata = getEditorialSeo("case-studies", source);

    assert.equal(metadata.title, expectedTitle);
    assert.ok(metadata.title.length <= 60);
    assert.ok(metadata.description.length <= 155);
    assert.ok(metadata.description.length < excerpt.length && metadata.description.endsWith("."));
    assert.deepEqual(source, { slug, title, excerpt });
  });
}

test("unknown entries and another editorial kind retain the supplied metadata", () => {
  const source = { slug: "new-project", title: "New project", excerpt: "New project description." };
  assert.deepEqual(getEditorialSeo("case-studies", source), { title: source.title, description: source.excerpt });
  assert.deepEqual(getEditorialSeo("blog", backlitFacade), { title: backlitFacade.title, description: backlitFacade.excerpt });
});

test("changing a reviewed source title disables the old editorial override", () => {
  const source = { ...backlitFacade, title: "Revised storefront project" };
  assert.deepEqual(getEditorialSeo("case-studies", source), { title: source.title, description: source.excerpt });
});

test("a later excerpt edit takes precedence over the reviewed description", () => {
  const source = { ...backlitFacade, excerpt: "A newly edited description of the project." };
  const metadata = getEditorialSeo("case-studies", source);
  assert.equal(metadata.title, "Backlit Fluted Metal Facade | No-Hotspot LED Case Study");
  assert.equal(metadata.description, source.excerpt);
});

test("top-15 editorial pages provide tailored DFM and sample-box CTA hooks", () => {
  const backlitBlogSeo = getEditorialSeo("blog", {
    slug: "backlit-metal-storefront-facades-diffuser-depth-led-uniformity-access",
    title: "Backlit Metal Facades: Diffuser Depth & LED Uniformity Spec",
    excerpt: "Backlit metal storefronts pass on three numbers: 1:1–1.5:1 diffuser setback, 5% LED uniformity and a driver reachable in 10 minutes. Seven approval gates.",
  });
  assert.equal(backlitBlogSeo.absoluteTitle, true);
  assert.ok(backlitBlogSeo.title.length <= 60 && backlitBlogSeo.description.length <= 155);

  const escalatorCta = getEditorialCommercialCta(
    "blog",
    "escalator-cladding-soffit-metal-panels-design-fabrication-guide",
    soffit.title,
    "en",
  );
  assert.match(escalatorCta.heading, /escalator cladding/i);
  assert.equal(escalatorCta.capabilityHref, "/capabilities/escalator-cladding-soffit-fabrication");
  assert.match(escalatorCta.whatsappHref, /^https:\/\/wa\.me\/8618825913441\?text=/);
  assert.match(inquiryMessage({ name: escalatorCta.inquirySubject, brief: "dfm-review" }), /Free DFM & Drawing Review/);
  assert.match(inquiryMessage({ name: escalatorCta.inquirySubject, brief: "finish-samples" }), /Finish Sample Box Request/);
});

test("reviewed blog metadata uses the blog namespace and keeps technical scope", () => {
  const source = {
    slug: "metalwork-welding-process-and-quality-control",
    title: "High-End Metalwork Welding: Full-Process Workmanship Standard",
    excerpt: "A full-process welding workmanship standard for luxury retail, residence and hotel interiors: weld grade zoning, the ten-step process chain, base-metal and filler matching, TIG and laser welding parameters, groove design, distortion control, post-weld finishing, defect prevention and acceptance criteria.",
  };
  const metadata = getEditorialSeo("blog", source);
  assert.equal(metadata.title, "High-End Metalwork Welding & Quality Control");
  assert.match(metadata.description, /TIG and laser welding/);
  assert.ok(metadata.description.length <= 160);
});
