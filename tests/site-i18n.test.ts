import assert from "node:assert/strict";
import test from "node:test";
import { CAPABILITIES, CAPABILITY_LINKS } from "../src/data/capabilities";
import { BRIEF_CHECKLIST } from "../src/data/homepage-redesign-data";
import { commonText } from "../src/i18n/common";
import { getHomeMessages } from "../src/i18n/home";
import { localizedCapability } from "../src/i18n/capabilities";
import { localizedArticleHref } from "../src/i18n/editorial";
import { localizeEditorial } from "../src/i18n/editorial-content";
import { inquiryError, localizedInquiryMessage } from "../src/i18n/inquiry";
import { languageAlternates, localizedPath, locales, translatedLocales, unlocalizedPath } from "../src/i18n/routing";
import { createInquiryAnalytics } from "../src/lib/inquiry-analytics";
import { inquiryAttribution } from "../src/lib/inquiries";
import { createPageMetadata } from "../src/lib/seo";

test("switching languages preserves deep links, anchors and search without duplicating prefixes", () => {
  for (const path of ["/", "/?ref=nav#liquid-home", "/about", "/blog?tag=metal", "/blog/some-post#heading", "/case-studies/one", "/capabilities/curved-architectural-cladding"]) {
    for (const locale of locales) {
      const href = localizedPath(locale, path);
      assert.equal(unlocalizedPath(href), path);
      for (const target of locales) {
        assert.equal(localizedPath(target, href), localizedPath(target, path));
      }
    }
  }
  assert.equal(localizedPath("ar", "/"), "/ar");
  assert.equal(localizedPath("pt", "/fr/about"), "/pt/about");
  for (const href of ["/admin/login", "/api/inquiries", "/images/metal.webp", "/_next/image?url=foo", "#top", "/framing", "//example.org/blog", "mailto:sales@example.org", "https://example.org/"]) {
    assert.equal(localizedPath("es", href), href);
  }
});

test("article guide index links go directly to the current language's blog", () => {
  for (const locale of locales) {
    const blog = locale === "en" ? "/blog" : `/${locale}/blog`;
    assert.equal(localizedArticleHref(locale, "/guides"), blog);
    assert.equal(localizedArticleHref(locale, "https://www.guoyaometal.com/guides/?a=1&amp;b=2#led"), blog + "?a=1&amp;b=2#led");
    assert.equal(localizedArticleHref(locale, "/es/guides#topics"), blog + "#topics");
  }
  for (const href of ["/guides/old-guide", "/guides-extra", "https://example.org/guides", "//example.org/guides", "/images/guides"]) {
    assert.equal(localizedArticleHref("pt", href), href);
  }
  assert.equal(localizedArticleHref("pt", "/products"), "/pt/capabilities/storefront-facades");
  assert.equal(localizedArticleHref("ar", "https://www.guoyaometal.com/blog/article#led"), "/ar/blog/article#led");
});

test("each translation has a self canonical and the same hreflang alternatives", () => {
  const path = "/capabilities/storefront-facades";
  const links = languageAlternates(path);
  assert.equal(links.en, path);
  assert.equal(links["x-default"], path);
  assert.equal(new Set(Object.values(links)).size, 5);
  for (const locale of locales) {
    const page = createPageMetadata({ title: "Page", description: "Text", path, locale, image: { url: "/image.webp", alt: "A" } });
    assert.deepEqual(page.alternates, { canonical: links[locale], languages: links });
    assert.equal(page.openGraph?.url, links[locale]);
  }
});

test("all languages cover the same home and about labels, substitutions and fabrication photos", async () => {
  const reference = await getHomeMessages("fr");
  for (const locale of translatedLocales) {
    const messages = await getHomeMessages(locale);
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(reference).sort());
    for (const [key, value] of Object.entries(messages)) {
      assert.ok(value.trim(), key);
      assert.deepEqual(value.match(/\{\w+\}/g)?.sort(), key.match(/\{\w+\}/g)?.sort(), key);
    }
    for (const { label } of [...CAPABILITY_LINKS, ...BRIEF_CHECKLIST]) {
      assert.notEqual(commonText(locale, label), label);
    }
    for (const original of CAPABILITIES) {
      const page = localizedCapability(locale, original);
      assert.equal(page.slug, original.slug);
      assert.equal(page.categoryMatch, original.categoryMatch);
      assert.notEqual(page.h1, original.h1);
      assert.equal(page.buyerFaqs.length, original.buyerFaqs.length);
      const photos = page.workshopProofGallery.flatMap((group) => group.photos);
      const originals = original.workshopProofGallery.flatMap((group) => group.photos);
      assert.deepEqual(photos.map((photo) => photo.src), originals.map((photo) => photo.src));
      photos.forEach((photo, index) => assert.notEqual(photo.caption, originals[index].caption));
    }
  }
});

test("untranslated or revised CMS records keep the live copy", () => {
  for (const slug of ["new-post", "helical-metal-feature-staircase"]) {
    const source = { slug, title: "Edited in CMS", excerpt: "Updated brief" };
    assert.equal(localizeEditorial("fr", source), source);
  }
});

test("localized inquiries preserve the submitted path and analytics classification", () => {
  for (const locale of translatedLocales) {
    const slug = "storefront-facades";
    const sourcePath = `/${locale}/capabilities/${slug}`;
    const name = commonText(locale, "Storefronts & facades");
    assert.equal(inquiryAttribution(sourcePath, "", { name }).sourcePath, sourcePath);
    assert.ok(localizedInquiryMessage(locale, { name }).includes(name));
    assert.notEqual(inquiryError(locale, "Enter your name."), "Enter your name.");
    let event;
    const analytics = createInquiryAnalytics((_, fields) => { event = fields; return true; });
    analytics.trackSavedInquiry({ responseOk: true, result: { success: true }, sourcePath, submissionId: "local" });
    assert.deepEqual(event, { form_id: "project_inquiry", page_type: "capability", capability_slug: slug });
  }
});
