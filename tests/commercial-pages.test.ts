import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import { CAPABILITIES, capabilityPath, type CapabilityPhoto } from "../src/data/capabilities";
import { SAMPLES_PATH } from "../src/data/commercial-paths";
import { getEditorialCommercialCta } from "../src/data/editorial-commercial-cta";
import { samplesPage } from "../src/data/samples";
import { ALL_CAPABILITIES, SPECIALIZED_CAPABILITIES, localizedCapabilityPage } from "../src/data/specialized-capabilities";
import { localizedInquiryMessage } from "../src/i18n/inquiry";
import { languageAlternates, locales, localizedPath } from "../src/i18n/routing";
import { inquiryAttribution } from "../src/lib/inquiries";

const escalator = "escalator-cladding-soffit-fabrication";
const columns = "hotel-column-covers-elevator-portals";
const brass = "custom-brass-reception-desks-bar-cladding";
const escalatorGuide = "escalator-cladding-soffit-metal-panels-design-fabrication-guide";
const groovingGuide = "v-grooving-sharp-edge-bending-stainless-steel-architectural-panels";
const finishes = "architectural-metal-finishes-brushed-mirror-hammered-pvd-guide";
const alloys = "stainless-steel-304-vs-316l-brass-bronze-commercial-projects";
const rfq = "how-to-prepare-rfq-package-custom-architectural-metalwork";

const reading = {
  [escalator]: [escalatorGuide, "why-1-to-1-factory-trial-assembly-matters-curved-metalwork", finishes, rfq],
  [columns]: ["stainless-steel-column-covers-panel-splits-reveal-joints-site-measurements", groovingGuide, alloys, rfq],
  [brass]: ["brushed-brass-vs-pvd-champagne-stainless-steel-commercial-interiors", finishes, alloys, rfq],
};

test("commercial destinations are unique, separate from the four core capabilities and available in five languages", () => {
  assert.deepEqual(new Set(locales), new Set(["en", "fr", "es", "ar", "pt"]));
  assert.deepEqual(ALL_CAPABILITIES, [...CAPABILITIES, ...SPECIALIZED_CAPABILITIES]);
  assert.deepEqual(new Set(SPECIALIZED_CAPABILITIES.map(({ slug }) => slug)), new Set(Object.keys(reading)));
  const samples = samplesPage("en");
  assert.equal(samples.slug, "samples");
  assert.equal(SAMPLES_PATH, "/samples");
  const slugs = [...ALL_CAPABILITIES.map(({ slug }) => slug), samples.slug];
  assert.equal(slugs.length, 8);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const route of [SAMPLES_PATH, ...SPECIALIZED_CAPABILITIES.map(({ slug }) => capabilityPath(slug))]) {
    const links = languageAlternates(route);
    assert.equal(links["x-default"], route);
    for (const locale of locales) {
      const expected = locale === "en" ? route : `/${locale}${route}`;
      assert.equal(links[locale], expected);
      const anchor = route === SAMPLES_PATH ? "#sample-box" : "#buyer-faq";
      assert.equal(localizedPath(locale, route + anchor), expected + anchor);
    }
  }
});

// Check nested keys and list lengths as well as the top-level translation fields.
function checkCopy(source: unknown, translated: unknown, key: string) {
  if (typeof source === "string") {
    assert.ok(typeof translated === "string" && translated.trim(), key);
    if (key.endsWith(".src") || key.endsWith(".id")) assert.equal(translated, source, key);
  } else if (source && typeof source === "object") {
    assert.ok(translated && typeof translated === "object", key);
    assert.deepEqual(Object.keys(translated).sort(), Object.keys(source).sort(), key);
    for (const [field, value] of Object.entries(source)) {
      checkCopy(value, Reflect.get(translated, field), `${key}.${field}`);
    }
  } else {
    assert.equal(translated, source, key);
  }
}

for (const locale of locales) {
  test(`${locale} commercial pages have complete copy, distinct FAQs, valid metadata and inquiry subjects`, () => {
    const samples = samplesPage(locale);
    const services = SPECIALIZED_CAPABILITIES.map((page) => localizedCapabilityPage(locale, page));
    const questions = new Set(CAPABILITIES.flatMap((page) =>
      localizedCapabilityPage(locale, page).buyerFaqs.map(({ question }) => question.trim()),
    ));
    const pages = [...services, samples];
    for (const key of ["seoTitle", "seoDescription", "h1", "inquiryProductName"] as const) {
      assert.equal(new Set(pages.map((page) => page[key])).size, pages.length, key);
    }
    for (const page of pages) {
      const original = page.slug === "samples" ? samplesPage("en") : SPECIALIZED_CAPABILITIES.find(({ slug }) => slug === page.slug);
      assert.ok(original);
      checkCopy(original, page, page.slug);
      if (locale !== "en") {
        assert.notEqual(page.h1, original.h1);
        assert.notEqual(page.seoTitle, original.seoTitle);
        assert.notEqual(page.seoDescription, original.seoDescription);
        assert.notEqual(page.heroImage.alt, original.heroImage.alt);
        page.buyerFaqs.forEach(({ question, answer }, index) => {
          assert.notEqual(question, original.buyerFaqs[index].question);
          assert.notEqual(answer, original.buyerFaqs[index].answer);
        });
      }
      assert.ok(page.seoTitle.length <= (page.slug === "samples" ? 60 : 65), page.seoTitle);
      assert.ok(page.seoDescription.length <= (page.slug === "samples" ? 155 : 160), page.seoDescription);
      assert.doesNotMatch(JSON.stringify(page), /\/(?:products|guides)(?:\/|["?#])/i);
      assert.ok(page.buyerFaqs.length >= 4 && page.buyerFaqs.length <= 5);
      for (const { question, answer } of page.buyerFaqs) {
        assert.ok(question.trim() && answer.trim());
        assert.ok(!questions.has(question.trim()), question);
        questions.add(question.trim());
      }
    }
    for (const page of services) {
      assert.ok("specialized" in page);
      assert.equal(page.categoryMatch, page.slug === brass ? "Display Vitrines & FF&E" : "Curved Cladding");
      assert.deepEqual(page.relatedBlogSlugs, reading[page.slug]);
      assert.equal(page.scopeMatrix.length, 4);
      assert.ok(page.scopeMatrix.every((row) => row.length === 4 && row.every((cell) => cell.trim())));
      assert.equal(page.engineeringHighlights.length, 4);
      const product = { name: page.inquiryProductName, brief: "dfm-review" } as const;
      const sourcePath = localizedPath(locale, capabilityPath(page.slug));
      assert.equal(inquiryAttribution(sourcePath, "", product).sourcePath, sourcePath);
      assert.ok(localizedInquiryMessage(locale, product).includes(product.name));
    }
  });

  test(`${locale} all seven finishes fit in a single localized sample request`, () => {
    const { checks, swatches, inquiryProductName: name } = samplesPage(locale);
    assert.equal(checks.length, 4);
    assert.equal(swatches.length, 7);
    assert.equal(new Set(swatches.map(({ id }) => id)).size, 7);
    const finishes = swatches.map((swatch) => swatch.name);
    assert.equal(new Set(finishes).size, 7);
    const message = localizedInquiryMessage(locale, { name, brief: "finish-samples", finishes });
    assert.ok(message.length <= 1000 && message.includes(name));
    for (const finish of finishes) assert.ok(message.includes(finish), finish);
  });
}

test("commercial photography uses the specified real WebP files with accurate dimensions", async () => {
  const samples = samplesPage("en");
  const groups: [CapabilityPhoto[], string[]][] = [
    [samples.swatches.map(({ photo }) => photo), [
      "satin-column-seam", "champagne-fluted-end-pod", "hammered-brass-mitre", "fluted-brass-counter",
      "lit-bronze-display-vitrine", "satin-island-base-detail", "brushed-handrail-scroll",
    ]],
  ];
  const photos = {
    [escalator]: ["atrium-escalator-cladding", "bare-fluted-escalator-panel", "champagne-fluted-end-pod", "suspended-escalator-trial"],
    [columns]: ["full-height-column-light-check", "column-ring-subframe", "satin-column-seam", "facade-subframe-junction"],
    [brass]: ["fluted-brass-counter", "fluted-counter-recess", "hammered-brass-mitre", "lit-hammered-brass-vitrine", "satin-metal-display-island"],
  };
  for (const page of SPECIALIZED_CAPABILITIES) {
    groups.push([[page.heroImage, ...page.workshopProofGallery.flatMap((group) => group.photos)], photos[page.slug]]);
  }
  for (const [images, expected] of groups) {
    assert.deepEqual(images.map(({ src }) => path.basename(src, ".webp")).sort(), [...expected].sort());
  }
  for (const { src, width, height } of [samples.heroImage, ...groups.flatMap(([images]) => images)]) {
    assert.match(src, /^\/images\/capabilities\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/);
    const image = await sharp(path.join("public", src)).metadata();
    assert.deepEqual([image.format, image.width, image.height], ["webp", width, height], src);
  }
});

test("escalator and column articles and projects lead to the matching specialist service", () => {
  for (const [kind, slug, target] of [
    ["blog", escalatorGuide, escalator],
    ["case-studies", "curved-fluted-escalator-atrium-cladding", escalator],
    ["blog", groovingGuide, columns],
    ["case-studies", "murray-road-column-cladding", columns],
  ] as const) {
    for (const locale of locales) {
      const cta = getEditorialCommercialCta(kind, slug, "Article", locale);
      assert.equal(cta.capabilityHref, `/capabilities/${target}`);
      assert.ok(cta.capabilityLabel && cta.dfmLabel && cta.sampleLabel);
    }
  }
});
