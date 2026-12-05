import assert from "node:assert/strict";
import test from "node:test";
import nodemailer from "nodemailer";
import { simpleParser } from "mailparser";
import sharp from "sharp";
import { mailboxMimeContent, OutboundError, parseOutboundForm, replyHeaders, smtpFailureStatus } from "../src/lib/mailbox/outbound-input";
import { renderDeliveryHtml, renderMailboxHtml, sanitizeOutboundHtml } from "../src/lib/mailbox/rich-content";
import { verifiedInlineImageMime } from "../src/lib/mailbox/inline-image";

function compose() {
  const form = new FormData();
  form.set("requestId", "3a92c758-6f8c-4119-9ceb-bc4dfd880857");
  form.set("to", "Buyer@EXAMPLE.test,other@example.test");
  form.set("cc", "Buyer@example.test; team@example.test");
  form.set("subject", "Sample quotation");
  form.set("body", "Attached quotation.\r\nPlease confirm receipt.");
  return form;
}

const imageUuid = "2bab7e91-35e8-41ca-a39a-2d9530205472";
const cid = imageUuid + "@guoyao.inline";
const quoteTag = `<img src="cid:${cid}" alt="Sample">`;

async function sampleImage(format: "png" | "jpeg" | "gif" | "webp" = "png") {
  const bytes = await sharp({ create: { width: 3, height: 2, channels: 3, background: "#336699" } }).toFormat(format).toBuffer();
  return new Uint8Array(bytes);
}

async function serializeAndRead(form: FormData) {
  const draft = await parseOutboundForm(form);
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "windows" });
  const result = await transport.sendMail({
    from: "sales@example.test", to: draft.to, cc: draft.cc, subject: draft.subject, ...mailboxMimeContent(draft),
    disableFileAccess: true, disableUrlAccess: true,
  });
  return { draft, wire: result.message.toString("utf8"), parsed: await simpleParser(result.message, { keepCidLinks: true }) };
}

test("mail requests normalize domains and preserve the local part, message lines, and private attachment bytes", async () => {
  const form = compose();
  form.append("attachments", new Blob(["example bytes"], { type: "application/pdf" }), "folder/报价.pdf");
  const draft = await parseOutboundForm(form);
  assert.deepEqual(draft.to, ["Buyer@example.test", "other@example.test"]);
  assert.deepEqual(draft.cc, ["team@example.test"]);
  assert.equal(draft.body, "Attached quotation.\nPlease confirm receipt.");
  assert.equal(draft.attachments[0].filename, "报价.pdf");
  assert.equal(draft.attachments[0].mimeType, "application/pdf");
  assert.equal(Buffer.from(draft.attachments[0].content).toString("utf8"), "example bytes");
  assert.equal((await parseOutboundForm(form)).requestHash, draft.requestHash);
  form.set("attachments", new Blob(["different bytes"], { type: "application/pdf" }), "报价.pdf");
  assert.notEqual((await parseOutboundForm(form)).requestHash, draft.requestHash);
  form.set("replyToId", "another-parent");
  assert.notEqual((await parseOutboundForm(form)).requestHash, draft.requestHash);
});

test("mail rejects malformed headers, unaddressed messages, oversized uploads and invalid send keys", async () => {
  for (const [name, value] of [
    ["to", ""], ["to", "bad@example.test\nBcc: fake@example.test"], ["cc", "https://example.test"],
    ["subject", "Quote\r\nBcc: other@example.test"], ["body", "   "], ["requestId", "not-a-uuid"],
    ["to", Array.from({ length: 51 }, (_, i) => `buyer${i}@example.test`).join(",")],
  ]) {
    const form = compose();
    form.set(name, value);
    await assert.rejects(() => parseOutboundForm(form), OutboundError);
  }
  const form = compose();
  form.append("attachments", new Blob([new Uint8Array(10 * 1024 * 1024 + 1)]), "large.pdf");
  await assert.rejects(() => parseOutboundForm(form), (error) => error instanceof OutboundError && error.status === 413);
  form.set("attachments", "file:///private");
  await assert.rejects(() => parseOutboundForm(form), OutboundError);
});

test("reply headers retain the original thread root, omit private fallback IDs and drop unsafe headers", () => {
  const root = "<r@example.test>";
  const parent = "<p@example.test>";
  assert.deepEqual(replyHeaders({ messageId: parent, references: [root, parent, root, "bogus\r\nBcc: hidden@example.test"] }),
    { inReplyTo: parent, references: [root, parent] });
  assert.deepEqual(replyHeaders({ messageId: "sha256:local-only", references: [] }), { inReplyTo: null, references: [] });
  const chain = Array.from({ length: 30 }, (_, i) => `<m${i}@example.test>`);
  const headers = replyHeaders({ messageId: parent, references: [root, ...chain] });
  assert.equal(headers.references.length, 21);
  assert.equal(headers.references[0], root);
  assert.equal(headers.references.at(-2), chain.at(-1));
  assert.equal(headers.references.at(-1), parent);
});

test("an interrupted SMTP conversation remains uncertain, while explicit rejections and setup failures are definitive", () => {
  for (const failure of [{ code: "ETIMEDOUT", timeoutType: "SOCKET_TIMEOUT" }, { code: "ECONNECTION", command: "CONN" }, undefined]) {
    assert.equal(smtpFailureStatus(failure), "UNKNOWN");
  }
  for (const failure of [{ code: "EAUTH" }, { responseCode: 450 }, { responseCode: 550 }, { code: "EDNS" }]) {
    assert.equal(smtpFailureStatus(failure), "FAILED");
  }
});

test("Nodemailer serializes formatted text, inline CID bytes and ordinary attachments as separate MIME parts", async () => {
  const form = compose();
  form.set("body", "Untrusted conflicting text");
  form.set("bodyHtml", `<p><strong>Finish options</strong></p>${quoteTag}<p>Our <a href="https://example.test/catalog">catalog</a></p>`);
  const pixels = await sampleImage();
  form.append("inline:" + imageUuid, new Blob([pixels], { type: "image/png" }), "sample.png");
  form.append("attachments", new Blob(["sample.pdf fixture"], { type: "application/pdf" }), "sample.pdf");
  const { draft, wire, parsed } = await serializeAndRead(form);
  assert.match(wire, /multipart\/alternative/i);
  assert.match(wire, /multipart\/related/i);
  assert.match(wire, /multipart\/mixed/i);
  assert.match(String(parsed.html), /<img [^>]*style="max-width:100%;height:auto"/);
  assert.equal(sanitizeOutboundHtml(String(parsed.html)).html, draft.bodyHtml);
  assert.ok(String(parsed.html).includes("cid:" + cid));
  assert.match(parsed.text!, /Finish options[\s\S]+\[Image\][\s\S]+catalog/);
  assert.ok(!parsed.text!.includes("Untrusted"));
  assert.equal(parsed.attachments.length, 2);
  const image = parsed.attachments.find((part) => part.cid === cid)!;
  assert.equal(image.contentDisposition, "inline");
  assert.equal(image.contentType, "image/png");
  assert.deepEqual(image.content, Buffer.from(pixels));
  const file = parsed.attachments.find((part) => part.filename === "sample.pdf")!;
  assert.equal(file.contentDisposition, "attachment");
  assert.equal(file.cid, undefined);
  assert.equal(file.content.toString(), "sample.pdf fixture");
  assert.equal((await parseOutboundForm(form)).requestHash, draft.requestHash);
  form.set("bodyHtml", draft.bodyHtml!.replaceAll("strong", "em"));
  assert.notEqual((await parseOutboundForm(form)).requestHash, draft.requestHash);
});

test("image-only and legacy text-only drafts have usable plain MIME bodies and compatible retry hashes", async () => {
  const legacy = await serializeAndRead(compose());
  assert.equal(legacy.draft.requestHash, "e35700666a3c05c00792b25d4c69ba6b8d722afbe0dc28d113fc4cc0ca71cb6f");
  assert.equal(legacy.draft.bodyHtml, null);
  assert.ok(!legacy.parsed.html);
  assert.doesNotMatch(legacy.wire, /Content-Type: text\/html/i);
  assert.equal(legacy.parsed.text?.trim(), "Attached quotation.\nPlease confirm receipt.");
  const form = compose();
  form.delete("body");
  form.set("bodyHtml", quoteTag);
  form.append("inline:" + imageUuid, new Blob([await sampleImage()]), "sample.png");
  const imageOnly = await serializeAndRead(form);
  assert.equal(imageOnly.parsed.text?.trim(), "[Image]");
  assert.equal(imageOnly.parsed.attachments[0].cid, cid);
});

test("the built-in signature logo uses a dedicated MIME part alongside ten uploaded files", async () => {
  const signatureCid = "guoyao-signature-v1@guoyaometal.com";
  const form = compose();
  form.set("bodyHtml", `<p>Attached quotation.</p>${quoteTag}
    <div data-mail-signature="guoyao-signature-v1" style="position:fixed" onclick="alert(1)">
      <img src="cid:${signatureCid}" alt="untrusted alt" width="9999" style="background:red" srcset="https://example.test/track">
      <p>Guoyao Metal</p>
    </div><div data-mail-signature="wrong-version" style="color:red">Thank you</div>`);
  form.append("inline:" + imageUuid, new Blob([await sampleImage()], { type: "image/png" }), "quote.png");
  for (let i = 0; i < 9; i++) form.append("attachments", new Blob(["quote"]), `quote-${i}.txt`);

  const { draft, parsed } = await serializeAndRead(form);
  const html = String(parsed.html);
  const bodyHtml = draft.bodyHtml!;
  assert.equal(draft.attachments.length, 10);
  assert.equal(parsed.attachments.length, 11);
  assert.match(bodyHtml, /<div data-mail-signature="guoyao-signature-v1">/);
  assert.doesNotMatch(bodyHtml, /style=|onclick|srcset|wrong-version|untrusted alt|9999/);
  assert.match(html, /<div data-mail-signature="guoyao-signature-v1" style="[^"]+">/);
  assert.doesNotMatch(html, /position:fixed|onclick|background:red|color:red|srcset|example\.test\/track|9999/);
  const logo = parsed.attachments.find((part) => part.cid === signatureCid)!;
  assert.equal(logo.contentDisposition, "inline");
  assert.equal(logo.contentType, "image/png");
  assert.equal(await verifiedInlineImageMime(logo.content), "image/png");
  assert.ok(html.includes(`src="cid:${signatureCid}" alt="Guoyao Metal" width="48" height="60"`));
  assert.equal((parsed.text?.match(/\[Image\]/g) ?? []).length, 1);
  assert.match(parsed.text ?? "", /Guoyao Metal/);

  const preview = renderMailboxHtml(bodyHtml, [{ id: "quote-file", contentId: cid }]);
  assert.ok(preview.includes('src="/brand/guoyao-signature-v1.png" alt="Guoyao Metal" width="48" height="60"'));
  assert.ok(preview.includes('src="/api/admin/mailbox/attachments/quote-file?inline=1"'));
  assert.doesNotMatch(preview, /style=|cid:/);
  assert.equal((await parseOutboundForm(form)).requestHash, draft.requestHash);

  form.append("inline:" + signatureCid, new Blob([await sampleImage()]), "fake-logo.png");
  await assert.rejects(() => parseOutboundForm(form), /does not match/);
});

test("sanitization permits formatting and explicit links; preview maps only this message's CID files", () => {
  const source = [
    "<style>bad-style</style><script>bad-script</script><svg><a>hidden-svg</a></svg>",
    '<a href="/admin" onclick="x()">relative</a><a href="//example.test">protocol relative</a>',
    '<a href="javas&#99;ript:alert(1)">bad link</a><a href="mailto:buyer@example.test">buyer</a>',
    '<a href="https://login@example.test/">embedded login</a>',
    '<a href="https://example.test" style="color:red">catalog</a>',
    '<img src="https://example.test/track"><img src="data:image/png;base64,AA=="><img src="/private">',
    "<blockquote><ol><li><u><em><b>kept</b></em></u></li></ol></blockquote>",
    `<img src="cid:${cid}" alt="red &amp; gold" style="position:fixed;width:9000px;background:url(https://example.test/track)" srcset="file:///img" onerror="alert(1)">`,
  ].join("");
  const clean = sanitizeOutboundHtml(source);
  assert.deepEqual([...clean.contentIds], [cid]);
  assert.doesNotMatch(clean.html, /bad-style|bad-script|hidden-svg|javascript|onclick|style=|srcset|onerror|\/admin|\/track|\/private|data:image|login@example.test/i);
  assert.match(clean.html, /<blockquote><ol><li><u><em><b>kept/);
  assert.match(clean.html, /href="mailto:buyer@example.test"/);
  assert.match(clean.html, /href="https:\/\/example.test"/);
  assert.equal((clean.html.match(/<img /g) || []).length, 1);
  const preview = renderMailboxHtml(clean.html, [{ id: "message-file", contentId: cid }]);
  assert.ok(preview.includes('src="/api/admin/mailbox/attachments/message-file?inline=1"'));
  assert.doesNotMatch(preview, /style=/i);
  const delivered = renderDeliveryHtml(source);
  assert.deepEqual(delivered.match(/style="[^"]*"/g), ['style="max-width:100%;height:auto"']);
  assert.doesNotMatch(delivered, /position:|9000px|background:|\/track|color:red/i);
  assert.ok(!preview.includes("cid:"));
  assert.ok(!renderMailboxHtml(source, []).includes("<img"));
  assert.ok(!renderMailboxHtml('<img src="/api/admin/mailbox/attachments/other?inline=1">', [{ id: "other", contentId: cid }]).includes("<img"));
});

test("inline images require matching CID uploads, decodable raster bytes and shared attachment limits", async () => {
  for (const format of ["png", "jpeg", "gif", "webp"] as const) {
    const bytes = await sampleImage(format);
    assert.equal(await verifiedInlineImageMime(bytes), "image/" + format);
    assert.equal(await verifiedInlineImageMime(bytes.slice(0, 15)), null);
  }
  const form = compose();
  form.set("bodyHtml", quoteTag);
  await assert.rejects(() => parseOutboundForm(form), /missing/);
  form.set("bodyHtml", '<p>Example<img src="cid:not-a-local-image"></p>');
  await assert.rejects(() => parseOutboundForm(form), /reference is invalid/);
  form.set("bodyHtml", quoteTag);
  form.append("inline:" + imageUuid, new Blob(["<svg></svg>"], { type: "image/png" }), "fake.png");
  await assert.rejects(() => parseOutboundForm(form), /valid PNG/);
  const blob = new Blob([await sampleImage()], { type: "image/png" });
  form.set("inline:" + imageUuid, blob, "image.png");
  form.append("inline:" + imageUuid, blob, "duplicate.png");
  await assert.rejects(() => parseOutboundForm(form), /does not match/);
  form.set("inline:" + imageUuid, blob, "image.png");
  form.set("bodyHtml", "<p>Text only</p>");
  await assert.rejects(() => parseOutboundForm(form), /does not match/);
  form.set("bodyHtml", quoteTag);
  for (let i = 0; i < 10; i++) form.append("attachments", new Blob(["x"]), `file-${i}.txt`);
  await assert.rejects(() => parseOutboundForm(form), /at most 10/);
  form.set("attachments", new Blob([new Uint8Array(10 * 1024 * 1024)]), "full.bin");
  await assert.rejects(() => parseOutboundForm(form), (e) => e instanceof OutboundError && e.status === 413);
  for (const html of ["<p><br></p>", "<blockquote> </blockquote>", '<p><img src="https://example.test/image"></p>']) {
    const empty = compose();
    empty.set("bodyHtml", html);
    await assert.rejects(() => parseOutboundForm(empty), /Enter a message/);
  }
});
