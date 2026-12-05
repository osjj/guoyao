import { SITE_NAME } from "../site-identity";
import type { MailboxItem, MailSendSource, MailStatus } from "./types";

export const siteInquirySenderName = `${SITE_NAME} website`;

export function displayStatus<T extends MailStatus>(message: { status: T; occurredAt: Date }, now = Date.now()): T | "UNKNOWN" {
  return message.status === "SENDING" && now - message.occurredAt.getTime() > 600_000 ? "UNKNOWN" : message.status;
}

export function mailSendSource(mail: { requestId: string | null; messageId: string; threadKey: string }): MailSendSource {
  if (!mail.requestId) return "synced";
  return mail.threadKey === mail.messageId ? "manual" : "reply";
}

export type InquiryNotice = Pick<MailboxItem, "fromAddress" | "fromName" | "replyTo" | "toAddresses" | "ccAddresses" | "subject" | "body">;
type NoticeScope = { from: readonly string[]; to: readonly string[]; siteUrl: string };

export function inquiryNoticeId(mail: InquiryNotice, scope: NoticeScope) {
  if (mail.fromName !== siteInquirySenderName || !mail.subject.startsWith(`[${SITE_NAME}] New inquiry - `) || !mail.replyTo) return null;
  if (!scope.from.includes(mail.fromAddress.toLowerCase())) return null;
  const recipients = [...mail.toAddresses, ...mail.ccAddresses];
  if (!recipients.length || recipients.some((address) => !scope.to.includes(address.toLowerCase()))) return null;

  const lines = mail.body.trimEnd().split(/\r?\n/);
  if (lines[0] !== `A new customer inquiry has been saved in the ${SITE_NAME} admin.`) return null;
  const id = /^Inquiry ID: ([a-z\d_-]{1,128})$/i.exec(lines[1] || "")?.[1];
  const replyAddress = mail.replyTo.toLowerCase();
  if (!id || !lines.slice(2, 8).some((line) => line.toLowerCase() === `email: ${replyAddress}`)) return null;
  const adminLink = `View and follow up: ${scope.siteUrl}/admin/inquiries/${encodeURIComponent(id)}`;
  return lines.at(-1) === adminLink && lines.at(-2)?.startsWith(`Source page: ${scope.siteUrl}/`) ? id : null;
}
