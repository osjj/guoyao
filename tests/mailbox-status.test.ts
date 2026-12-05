import assert from "node:assert/strict";
import test from "node:test";
import { buildInquiryEmail } from "../src/lib/inquiry-email";
import { displayStatus, inquiryNoticeId, mailSendSource, siteInquirySenderName } from "../src/lib/mailbox/status";

test("website inquiry candidates match the generated email and configured sender and recipient scope", () => {
  const siteUrl = "https://www.guoyaometal.com";
  const record = {
    id: "q-check-1", email: "buyer@example.test", name: "Buyer", companyName: "Sample",
    countryCode: "", phone: "", message: "Please quote the fixture.", sourcePath: "/contact",
    productName: null, productSku: null, createdAt: new Date("2026-11-30T11:00:00Z"),
  };
  const message = buildInquiryEmail(record, siteUrl);
  const sample = {
    fromAddress: "sales@example.test", fromName: siteInquirySenderName,
    toAddresses: ["notifications@example.test"], ccAddresses: [], replyTo: record.email,
    subject: message.subject, body: message.text.replaceAll("\n", "\r\n"),
  };
  const scope = { from: ["sales@example.test"], to: ["notifications@example.test"], siteUrl };
  assert.equal(inquiryNoticeId(sample, scope), record.id);
  for (const changes of [
    { fromAddress: "external@example.test" }, { fromName: "External sender" },
    { toAddresses: ["notifications@example.test", "unknown@example.test"] },
    { subject: "Re: " + message.subject }, { replyTo: "wrong@example.test" },
    { body: sample.body.replace(siteUrl, "https://other.example.test") },
    { body: "Forwarded notice\n" + sample.body },
  ]) {
    assert.equal(inquiryNoticeId({ ...sample, ...changes }, scope), null);
  }
});

test("outbound provenance distinguishes imported mail, fresh mail, and replies without a header ID", () => {
  const root = { messageId: "<sent@example.test>", threadKey: "<sent@example.test>" };
  assert.equal(mailSendSource({ ...root, requestId: null }), "synced");
  assert.equal(mailSendSource({ ...root, requestId: "local-attempt" }), "manual");
  assert.equal(mailSendSource({ ...root, requestId: "local-attempt", threadKey: "sha256:original-without-message-id" }), "reply");
});

test("only stale unfinished delivery attempts display an unknown outcome", () => {
  const occurredAt = new Date("2026-11-30T11:00:00Z");
  const now = occurredAt.getTime() + 600_000;
  assert.equal(displayStatus({ status: "SENDING", occurredAt }, now), "SENDING");
  assert.equal(displayStatus({ status: "SENDING", occurredAt }, now + 1), "UNKNOWN");
  assert.equal(displayStatus({ status: "FAILED", occurredAt }, now + 1), "FAILED");
  assert.equal(displayStatus({ status: "SENT", occurredAt }, now + 1), "SENT");
});
