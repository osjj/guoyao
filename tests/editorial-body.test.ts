import assert from "node:assert/strict";
import test from "node:test";
import { bodies, type BodyFields } from "../src/i18n/bodies";
import { localizedBody, translatedRevision, translateFields } from "../src/i18n/editorial-body";
import { languageAlternates, locales, translatedLocales } from "../src/i18n/routing";
import { isolateTechnicalValues } from "../src/i18n/technical-values";
import { readArticleTable } from "../src/lib/article-content";
import { createEditorialDetailLoader } from "../src/lib/editorial-request";

test("overlapping locale requests share only the pending public read for their slug", async () => {
  let calls = 0;
  const read = createEditorialDetailLoader(async (slug) => slug + ++calls);
  const values = await Promise.all([...locales.map(() => read("a")), read("b")]);
  assert.deepEqual(values, [...locales.map(() => "a1"), "b2"]);
  assert.equal(await read("a"), "a3");
});

test("failed and timed-out editorial reads are released before a retry", async () => {
  let calls = 0;
  const read = createEditorialDetailLoader(async () => {
    if (++calls === 1) throw new Error("unavailable");
    if (calls === 2) return new Promise<never>(() => {});
    return "recovered";
  }, 10);
  await assert.rejects(read("a"), /unavailable/);
  await assert.rejects(read("a"), /timed out/);
  assert.equal(await read("a"), "recovered");
});

const signature = (value: string) => {
  const table = readArticleTable(value);
  return {
    tags: value.match(/<\/?[a-z]+(?: ?\/)?>/g)?.sort(),
    numbers: value.match(/\d+/g)?.sort(),
    symbols: value.replaceAll("٪", "%").replaceAll("µ", "μ").match(/≤|≥|±|&lt;|&gt;|%|°|ΔE|⁻⁶|μm|×/g)?.sort(),
    table: table && [table.headings.length, table.rows.length],
  };
};

test("all published translations retain the original figures, technical symbols, markup and table shape", async () => {
  const entries = Object.entries(bodies);
  assert.equal(entries.filter(([key]) => key.startsWith("blog/")).length, 15);
  assert.equal(entries.filter(([key]) => key.startsWith("case-studies/")).length, 6);
  for (const [key, entry] of entries) {
    const fields = await entry.load();
    assert.ok(Object.keys(fields).length > 0, key);
    for (const [path, field] of Object.entries(fields)) {
      const expected = signature(field.en);
      for (const locale of translatedLocales) {
        const text = field[locale];
        const label = [key, path, locale].join(" ");
        assert.ok(text.trim(), label);
        if (field.en.length > 40) assert.notEqual(text, field.en, label);
        assert.deepEqual(signature(text), expected, label);
      }
    }
  }
});

test("only matching revisions have localized sitemap entries, self canonicals and reciprocal alternates", async () => {
  const slug = "helical-metal-feature-staircase";
  const path = "/case-studies/" + slug;
  const updatedAt = new Date(bodies[path.slice(1)].updatedAt);
  assert.ok(translatedRevision("case-studies", { slug, updatedAt }));
  assert.equal(translatedRevision("blog", { slug, updatedAt }), undefined);
  assert.equal(translatedRevision("case-studies", { slug, updatedAt: new Date(0) }), undefined);

  // Rebuild the text fields from the dictionary without any CMS credentials.
  const fields = await bodies[path.slice(1)].load();
  const fixture: Record<string, unknown> = {};
  for (const [path, field] of Object.entries(fields)) {
    const keys = path.split(".");
    const last = keys.pop()!;
    let parent = fixture;
    for (const key of keys) parent = (parent[key] ??= {}) as Record<string, unknown>;
    parent[last] = field.en;
  }
  for (const locale of locales) {
    const result = await localizedBody("case-studies", { slug, updatedAt }, locale, fixture);
    assert.equal(result.bodyLocale, locale);
    assert.equal(result.metadata.robots, undefined);
    const languages = languageAlternates(path);
    assert.deepEqual(result.metadata.alternates, { canonical: languages[locale], languages });
    assert.equal(result.translated?.introduction, fields.introduction[locale]);
  }

  for (const [revision, content] of [
    [new Date(0), fixture], [updatedAt, { ...fixture, introduction: "Changed" }], [updatedAt, null],
  ] as const) {
    const result = await localizedBody("case-studies", { slug, updatedAt: revision }, "ar", content);
    assert.equal(result.bodyLocale, "en");
    assert.equal(result.translated, null);
    assert.deepEqual(result.metadata.robots, { index: false, follow: true });
    assert.deepEqual(result.metadata.alternates, { canonical: path });
  }
});

test("localized blocks keep live anchor attributes and media, with no partial updates on mismatch", () => {
  const block = { type: "paragraph", id: "title", data: { text: '<a href="/blog#one">One</a> <a href="/about">Two</a>' } };
  const image = { type: "image", data: { file: { url: "/photo.webp" } } };
  const source = { blocks: [block, image] as const };
  const fields: BodyFields = { "blocks.0.data.text": {
    en: "<a>One</a> <a>Two</a>", fr: "<a>Un</a> <a>Deux</a>", es: "<a>Uno</a> <a>Dos</a>",
    pt: "<a>Um</a> <a>Dois</a>", ar: "<a>واحد</a> <a>اثنان</a>",
  } };
  const result = translateFields(source, fields, "fr");
  assert.deepEqual(result?.blocks[1], image);
  assert.equal(result?.blocks[0].data.text, '<a href="/blog#one">Un</a> <a href="/about">Deux</a>');
  assert.match(block.data.text, /One/);
  assert.equal(translateFields({ ...source, title: "New" }, fields, "es"), null);
  fields["blocks.0.data.text"].pt = "<a>Um</a>";
  assert.equal(translateFields(source, fields, "pt"), null);
});

test("Arabic technical values keep signs, dimensions and ranges left-to-right without altering attributes", () => {
  const text = '<a href="/blog/304-316#test">الفولاذ 316L</a> ≤ 0.5 mm، 8–12 L/min و300 × 300 mm';
  const result = isolateTechnicalValues(text);
  assert.equal(result.replace(/<\/?bdi(?: dir="ltr")?>/g, ""), text);
  for (const value of ["≤ 0.5 mm", "8–12 L/min", "300 × 300 mm"]) {
    assert.ok(result.includes('<bdi dir="ltr">' + value + '</bdi>'));
  }
  assert.ok(result.startsWith('<a href="/blog/304-316#test">'));
});
