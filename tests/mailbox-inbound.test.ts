import assert from "node:assert/strict";
import test from "node:test";
import { belongsToMailbox, inboundMessageIds, readInboundHeaders, readInboundMessage, type InboundMessage } from "../src/lib/mailbox/inbound-mime";
import { scanInboundUids } from "../src/lib/mailbox/inbound-scan";
import { isReplyToAdminMail, type ReplyAncestor } from "../src/lib/mailbox/inbound-replies";

const account = "sales@example.test";
const forwardingInbox = "shared@example.test";
const header = (...lines: string[]) => Buffer.from([...lines, "", ""].join("\r\n"));

test("a shared inbox matches the exact business address before considering reply ancestry", async () => {
  const unrelated = await readInboundHeaders(header(
    "From: Buyer <buyer@example.test>",
    'To: "sales@example.test" <other@example.test>',
    "X-Original-To: sales@example.test.other", "Delivered-To: shared@example.test",
    "In-Reply-To: <known-business-message@example.test>",
  ));
  assert.equal(belongsToMailbox(unrelated, account, forwardingInbox, "INBOUND"), false);
  assert.equal(belongsToMailbox(unrelated, account, account, "INBOUND"), true);
  for (const field of ["To", "Cc", "Bcc", "X-Forwarded-To", "X-Original-To", "X-Original-Recipient", "Envelope-To", "Delivered-To"]) {
    const forwarded = await readInboundHeaders(header(`${field}: Sales <SALES@example.TEST>`));
    assert.equal(belongsToMailbox(forwarded, account, forwardingInbox, "INBOUND"), true, field);
  }
  const unrelatedSent = await readInboundHeaders(header("From: shared@example.test", "To: sales@example.test"));
  const ownSent = await readInboundHeaders(header("From: Sales <SALES@example.test>", "To: buyer@example.test"));
  assert.equal(belongsToMailbox(unrelatedSent, account, forwardingInbox, "OUTBOUND"), false);
  assert.equal(belongsToMailbox(ownSent, account, forwardingInbox, "OUTBOUND"), true);
});

test("a reply into a shared mailbox must reference admin mail actually addressed to that sender", async () => {
  const outbound: ReplyAncestor = {
    messageId: "<admin@example.test>", direction: "OUTBOUND", status: "SENT", requestId: "app-request",
    toAddresses: ["Buyer@example.test", "bounced@example.test"], ccAddresses: ["Design@example.test"],
    rejectedAddresses: ["Bounced@example.test"], references: [], inReplyTo: null,
  };
  const reply = async (sender: string, links: string[], attempt = outbound) =>
    isReplyToAdminMail(sender, links, null, async (ids) => ids.includes(attempt.messageId) ? [attempt] : []);
  assert.equal(await reply("buyer@example.test", [outbound.messageId]), true);
  assert.equal(await reply("design@example.test", [outbound.messageId]), true);
  for (const status of ["SENDING", "UNKNOWN"] as const) assert.equal(await reply("buyer@example.test", [outbound.messageId], { ...outbound, status }), true);
  assert.equal(await reply("buyer@example.test", [outbound.messageId], { ...outbound, status: "FAILED" }), false);
  assert.equal(await reply("buyer@example.test", [outbound.messageId], { ...outbound, requestId: null }), false);
  assert.equal(await reply("bounced@example.test", [outbound.messageId]), false);
  assert.equal(await reply("someone-else@example.test", [outbound.messageId]), false);
  assert.equal(await reply("buyer@example.test", []), false);
  assert.equal(await reply("buyer@example.test", ["<private@example.test>"]), false);
});

test("parent-only follow-ups trace saved message IDs back to the original admin send", async () => {
  const send: ReplyAncestor = {
    messageId: "<send@example.test>", direction: "OUTBOUND", status: "SENT", requestId: "request",
    toAddresses: ["buyer@example.test"], ccAddresses: [], rejectedAddresses: [], references: [], inReplyTo: null,
  };
  const first: ReplyAncestor = {
    ...send, messageId: "<r1@example.test>", direction: "INBOUND", status: "RECEIVED",
    requestId: null, references: [send.messageId], inReplyTo: send.messageId,
  };
  const second: ReplyAncestor = { ...first, messageId: "<r2@example.test>", references: [], inReplyTo: first.messageId };
  const rows = [send, first, second];
  const find = async (ids: string[]) => rows.filter((row) => ids.includes(row.messageId));
  assert.equal(await isReplyToAdminMail("buyer@example.test", [], second.messageId, find), true);
  assert.equal(await isReplyToAdminMail("someone-else@example.test", [], second.messageId, find), false);
  // A cycle in stored incoming headers cannot manufacture evidence of a sent message.
  first.references = [];
  first.inReplyTo = second.messageId;
  assert.equal(await isReplyToAdminMail("buyer@example.test", [], second.messageId, find), false);
});

test("plain-text MIME rendering keeps decoded private attachments and stable header identity", async () => {
  const lines = [
    "From: Buyer <buyer@example.test>", "Reply-To: sourcing@example.test", "To: sales@example.test",
    "References: <Root@EXAMPLE.TEST> <Reply@example.test>", "In-Reply-To: <Reply@EXAMPLE.TEST>",
    "Subject: Quote request", "MIME-Version: 1.0", 'Content-Type: multipart/mixed; boundary="sample"',
  ];
  const raw = Buffer.from([...lines, "", "--sample", "Content-Type: text/html; charset=UTF-8", "", "<p>Hello buyer</p>",
    "--sample", 'Content-Type: application/pdf; name="sample.pdf"', 'Content-Disposition: attachment; filename="sample.pdf"',
    "Content-Transfer-Encoding: base64", "", "JVBERg==", "--sample--", ""].join("\r\n"));
  const headers = await readInboundHeaders(header(...lines));
  const result = await readInboundMessage(headers, raw, "unused", "INBOUND", new Date(0), false);
  assert.equal(result.body.trim(), "Hello buyer");
  assert.equal(result.replyTo, "sourcing@example.test");
  assert.equal(result.isRead, false);
  assert.equal(result.occurredAt.getTime(), 0);
  assert.deepEqual(result.references, ["<Root@example.test>", "<Reply@example.test>"]);
  assert.equal(result.inReplyTo, "<Reply@example.test>");
  assert.equal(result.attachments[0].filename, "sample.pdf");
  assert.equal(Buffer.from(result.attachments[0].content).toString(), "%PDF");
  assert.match(result.messageId, /^sha256:[a-f0-9]{64}$/);
  const secondCopy = await readInboundMessage(headers, raw, "different uid", "INBOUND", new Date(1234), true);
  assert.equal(result.messageId, secondCopy.messageId);
  assert.equal("otherRecipients" in result, false);
  const oversized = await readInboundMessage(headers, null, "large-header-digest", "OUTBOUND", new Date(0), false);
  assert.match(oversized.body, /25 MiB/);
  assert.equal(oversized.isRead, true);
  assert.deepEqual(inboundMessageIds("<ID@EXAMPLE.test> <ID@example.test> <invalid id> <too@many@signs>"), ["<ID@example.test>"]);
});

test("sync checkpoints a bounded page and resumes across UID gaps without replaying messages", async () => {
  const ids = Array.from({ length: 28 }, (_, i) => i * 3 + 1);
  const stored: number[] = [];
  let cursor = 0;
  const read = async (uid: number) => ({ message: { messageId: String(uid) } as InboundMessage, bytes: 12 });
  const commit = async (previous: number, next: number, message: InboundMessage | null) => {
    assert.equal(previous, cursor);
    cursor = next;
    if (message) stored.push(next);
    return !!message;
  };
  assert.deepEqual(await scanInboundUids(ids.toReversed(), 0, 120, () => false, read, commit), { imported: 25, hasMore: true });
  assert.equal(cursor, ids[24]);
  assert.deepEqual(await scanInboundUids(ids, cursor, 120, () => false, read, commit), { imported: 3, hasMore: false });
  assert.equal(cursor, 120);
  assert.deepEqual(stored, ids);
});

test("large bodies and excessive attachment counts include an explicit import notice", async () => {
  const lines = ["From: buyer@example.test", 'Content-Type: multipart/mixed; boundary="cap"'];
  const attachments = Array.from({ length: 51 }, (_, i) => ["--cap", 'Content-Type: application/octet-stream',
    `Content-Disposition: attachment; filename="file-${i}.txt"`, "", "file"].join("\r\n"));
  const raw = Buffer.from([...lines, "", "--cap", "Content-Type: text/plain", "", "x".repeat(101_000), ...attachments, "--cap--", ""].join("\r\n"));
  const result = await readInboundMessage(await readInboundHeaders(header(...lines)), raw, "unused", "INBOUND", new Date(), false);
  assert.ok(result.body.length < 101_000);
  assert.match(result.body, /Body shortened/);
  assert.match(result.body, /first 50 of 51 attachments/);
  assert.equal(result.attachments.length, 50);
});

test("network interruption preserves the last committed UID and retries the failed message", async () => {
  let cursor = 0;
  const imported: number[] = [];
  async function commit(previous: number, next: number, message: InboundMessage | null) {
    assert.equal(previous, cursor);
    cursor = next;
    if (message) imported.push(next);
    return !!message;
  }
  async function read(uid: number) {
    return { message: uid === 2 ? null : { messageId: String(uid) } as InboundMessage, bytes: 10 };
  }
  await assert.rejects(scanInboundUids([1, 2, 3, 4], 0, 5, () => false, async (uid) => {
    if (uid === 3) throw new Error("disconnected");
    return read(uid);
  }, commit), /disconnected/);
  assert.equal(cursor, 1);
  await scanInboundUids([2, 3, 4], cursor, 5, () => false, read, commit);
  assert.deepEqual(imported, [1, 3, 4]);
  assert.equal(cursor, 5);
});
