import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { markdownToArticleEditorData, parseArticleEditorJson, readArticleTable } from "../src/lib/article-content";
import { articlePhotoLabels } from "../src/data/article-photo-labels";
import columnCase from "../content/case-drafts/murray-road-column-cladding.meta.json";
import columns from "../content/drafts/stainless-steel-column-covers-panel-splits-reveal-joints-site-measurements.draft.json";
import escalator from "../content/drafts/escalator-cladding-soffit-metal-panels-design-fabrication-guide.draft.json";
import finishes from "../content/drafts/architectural-metal-finishes-brushed-mirror-hammered-pvd-guide.draft.json";

for (const [draft, tableCount] of [[columns, 2], [escalator, 1], [finishes, 2]] as const) {
  test(`reviewed guide matches its editable source and tables: ${draft.slug}`, () => {
    assert.equal(draft.status, "DRAFT");
    assert.equal(draft.publishedAt, null);
    const stored = parseArticleEditorJson(draft.content);
    assert.ok(stored);
    const md = readFileSync(`content/drafts/${draft.slug}.md`, "utf8")
      .replace(/\(img:(\d+)\)/g, (_, index) => `(${draft.assets[Number(index)].url})`);
    const expected = markdownToArticleEditorData(md);
    assert.deepEqual(stored.blocks.map(b => b.type), expected.blocks.map(b => b.type));
    assert.equal(stored.blocks.filter(b => readArticleTable(b.data.text)).length, tableCount);
    const images = (data: typeof expected) => data.blocks.filter(b => b.type === "image").map(b => b.data.file);
    assert.deepEqual(images(stored), images(expected));
    const manifest = JSON.parse(readFileSync(`content/drafts/${draft.slug}.meta.json`, "utf8"));
    const sources = images(stored).map(file => (file as { url: string }).url);
    assert.deepEqual(sources.filter(src => src.startsWith("/")), manifest.siteImages ?? []);
    assert.deepEqual(sources.filter(src => src.startsWith("https://")), draft.assets.slice(1).map(asset => asset.url));
  });
}

test("column cover photography comes from the documented workshop trial", () => {
  const photoKeys = new Set([columnCase.cover.key, ...columnCase.images.map(image => image.key)]);
  assert.equal(new Set(columns.assets.map(asset => asset.url)).size, 6);
  assert.equal(columns.coverImage, columns.assets[0].url);
  for (const asset of columns.assets) {
    assert.ok(photoKeys.has(asset.key));
    assert.equal(asset.url, `https://media.guoyaometal.com/${asset.key}`);
  }
});

test("only the intended escalator photograph carries the four location labels", () => {
  const annotated = (content: string) => parseArticleEditorJson(content)?.blocks.flatMap(({ data, type }) => {
    if (type !== "image") return [];
    const photo = articlePhotoLabels.get((data.file as { url: string }).url);
    return photo ? photo.labels.map(label => label.text) : [];
  });
  assert.deepEqual(annotated(escalator.content), ["Soffit", "Side fascia", "Joint line", "End pod"]);
  assert.deepEqual(annotated(columns.content), []);
  assert.deepEqual(annotated(finishes.content), []);
});
