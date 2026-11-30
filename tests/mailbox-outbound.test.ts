import assert from "node:assert/strict";
import test from "node:test";
import { OutboundError, parseOutboundForm, replyHeaders, smtpFailureStatus } from "../src/lib/mailbox/outbound-input";

function compose() {
  const form = new FormData();
  form.set("requestId", "3a92c758-6f8c-4119-9ceb-bc4dfd880857");
  form.set("to", "Buyer@EXAMPLE.test,other@example.test");
  form.set("cc", "Buyer@example.test; team@example.test");
  form.set("subject", "Sample quotation");
  form.set("body", "Attached quotation.\r\nPlease confirm receipt.");
  return form;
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
