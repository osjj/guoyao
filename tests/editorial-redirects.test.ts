import assert from "node:assert/strict";
import test from "node:test";
import config from "../next.config";
import { bodies } from "../src/i18n/bodies";

test("the numbered URLs found in Search Console redirect directly to the original article or case", async () => {
  const redirects = await config.redirects!();
  const examples = [
    ["/blog/luxury-metalwork-requirements-designers-owners-1", "/blog/luxury-metalwork-requirements-designers-owners"],
    ["/case-studies/murray-road-column-cladding-1", "/case-studies/murray-road-column-cladding"],
    ["/case-studies/curved-fluted-escalator-atrium-cladding-0", "/case-studies/curved-fluted-escalator-atrium-cladding"],
  ];
  for (const [source, destination] of examples) {
    for (const prefix of ["", "/:locale(fr|es|ar|pt)"]) {
      const rule = redirects.find((entry) => entry.source === prefix + source);
      assert.equal(rule?.destination, (prefix ? "/:locale" : "") + destination);
      assert.equal(rule?.permanent, true);
    }
  }
});

test("only exact legacy suffixes redirect and no published slug is shadowed", async () => {
  const redirects = await config.redirects!();
  const sources = new Set(redirects.map(({ source }) => source));
  assert.equal(sources.size, redirects.length);
  for (const key of Object.keys(bodies)) assert.ok(!sources.has("/" + key), key);
  const numbered = redirects.filter(({ source }) => /^\/(blog|case-studies)\/.*-\d+$/.test(source));
  assert.equal(numbered.length, 13);
  for (const { source, destination } of numbered) {
    assert.match(source, /^\/(blog|case-studies)\/[a-z0-9-]+-\d+$/);
    assert.equal(destination, source.replace(/-\d+$/, ""));
    assert.ok(bodies[destination.slice(1)], destination);
    assert.ok(!sources.has(destination), destination);
  }
});

test("legacy archived case study URLs found in Search Console 301 redirect cleanly in all locales", async () => {
  const redirects = await config.redirects!();
  const legacyCases = [
    ["/case-studies/sephora-luxury-retail-fit-out", "/case-studies"],
    ["/case-studies/cartier-backlit-gold-facade", "/case-studies/backlit-fluted-metal-boutique-facade"],
    ["/case-studies/four-seasons-hotel-lobby-metalwork", "/case-studies/luxury-hotel-lobby-brass-vitrines-ffe"],
    ["/case-studies/piaget-boutique-entrance-portal", "/case-studies/elliptical-curved-metal-entrance-pavilion"],
  ];
  for (const [source, destination] of legacyCases) {
    for (const prefix of ["", "/:locale(fr|es|ar|pt)"]) {
      const rule = redirects.find((entry) => entry.source === prefix + source);
      assert.equal(rule?.destination, (prefix ? "/:locale" : "") + destination);
      assert.equal(rule?.permanent, true);
    }
  }
});
