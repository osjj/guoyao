import assert from "node:assert/strict";
import test from "node:test";
import { replyRecipients } from "../src/components/admin/mailbox/reply-recipients";
import { InvalidMailboxSender, senderPolicyForConnection, smtpSenderAddress } from "../src/lib/mailbox/sender-identity";

const business = "sales@example.test";
const qq = "guoyao-demo@qq.com";
const qqSmtp = { host: "smtp.qq.com", user: qq };

test("only an explicitly saved QQ SMTP login opts into sending from QQ", () => {
  const verified = senderPolicyForConnection("smtp", "qq", qq);
  assert.equal(smtpSenderAddress(business, { ...qqSmtp, ...verified }), qq);
  assert.equal(smtpSenderAddress(business, qqSmtp), business);
  for (const other of ["exmail", "server", "smtp2go", "gmail"]) {
    assert.deepEqual(senderPolicyForConnection("smtp", other, qq), {});
  }
  assert.deepEqual(senderPolicyForConnection("imap", "qq", qq), {});
});

test("QQ sender identity is an exact provider login with a verified QQ domain", () => {
  for (const user of ["12345", "person@example.test", "person@qq.com.invalid", "person@qq.com\r\nBcc: other@qq.com", "Display <person@qq.com>"]) {
    assert.throws(() => senderPolicyForConnection("smtp", "qq", user), InvalidMailboxSender);
    assert.throws(() => smtpSenderAddress(business, { ...qqSmtp, user, senderMode: "qq-login" }), InvalidMailboxSender);
  }
  assert.equal(smtpSenderAddress(business, { ...qqSmtp, user: "Sales@QQ.COM", senderMode: "qq-login" }), "Sales@qq.com");
  assert.throws(() => smtpSenderAddress(business, { ...qqSmtp, host: "smtp.exmail.qq.com", senderMode: "qq-login" }), InvalidMailboxSender);
});

test("reply recipients exclude both own addresses, including mixed-case To and Cc on sent mail", () => {
  const inbound = { direction: "INBOUND" as const, fromAddress: "buyer@example.test", replyTo: "purchasing@example.test",
    toAddresses: [qq], ccAddresses: [business.toUpperCase(), "project@example.test", qq.toUpperCase(), "buyer@example.test"] };
  assert.deepEqual(replyRecipients(inbound, [business, qq]), { to: "purchasing@example.test", cc: "project@example.test" });
  const outbound = { direction: "OUTBOUND" as const, fromAddress: qq, replyTo: null,
    toAddresses: [business, qq.toUpperCase(), "buyer@example.test"], ccAddresses: [qq, "project@example.test", "buyer@example.test"] };
  assert.deepEqual(replyRecipients(outbound, [business, qq]), { to: "buyer@example.test", cc: "project@example.test" });
});
