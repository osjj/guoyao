import { createHash } from "node:crypto";
import { htmlToText } from "html-to-text";
import { simpleParser, type AddressObject, type EmailAddress } from "mailparser";
import addressparser from "nodemailer/lib/addressparser";

export const MAX_MIME_BYTES = 25 * 1024 * 1024;
const BODY_CHARACTER_LIMIT = 100_000;
const ATTACHMENT_LIMIT = 50;
const FORWARD_HEADERS = ["delivered-to", "x-original-to", "x-original-recipient", "envelope-to", "x-envelope-to", "x-forwarded-to", "x-rcpt-to"];
export const SYNC_HEADERS = [
  "From", "To", "Cc", "Bcc", "Reply-To", "Date", "Subject", "Message-ID", "In-Reply-To", "References", ...FORWARD_HEADERS,
];

function clean(value: string, max: number) {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max).toWellFormed();
}

function addresses(value?: AddressObject | AddressObject[]) {
  function flatten(list: EmailAddress[]): { address: string; name: string }[] {
    return list.flatMap((item) => {
      if (item.group) return flatten(item.group);
      const address = item.address?.trim().toLowerCase();
      return address && address.length <= 320 && /^[^<>\s@\u0000-\u001f\u007f]+@[^<>\s@\u0000-\u001f\u007f]+$/.test(address)
        ? [{ address, name: clean(item.name || "", 300) }] : [];
    });
  }
  return (Array.isArray(value) ? value : value ? [value] : []).flatMap((entry) => flatten(entry.value));
}

export function inboundMessageIds(header?: string | string[]) {
  const input = Array.isArray(header) ? header.join(" ") : header || "";
  const ids = new Set<string>();
  for (const match of input.matchAll(/<([^<>@\s\u0000-\u001f\u007f]+)@([^<>@\s\u0000-\u001f\u007f]+)>/g)) {
    if (Buffer.byteLength(match[0]) <= 998) ids.add(`<${match[1]}@${match[2].toLowerCase()}>`);
  }
  const list = [...ids];
  return list.length > 64 ? [list[0], ...list.slice(-63)] : list;
}

export async function readInboundHeaders(source: Buffer) {
  const parsed = await simpleParser(source, { skipHtmlToText: true, skipTextToHtml: true, skipImageLinks: true });
  const sender = addresses(parsed.from)[0];
  const forwardRecipients = parsed.headerLines.filter((line) => FORWARD_HEADERS.includes(line.key.toLowerCase()))
    .flatMap(({ line }) => addressparser(line.slice(line.indexOf(":") + 1), { flatten: true }).map((item) => item.address.trim().toLowerCase()));
  return {
    messageId: inboundMessageIds(parsed.messageId)[0] || null,
    references: inboundMessageIds(parsed.references),
    inReplyTo: inboundMessageIds(parsed.inReplyTo).at(-1) ?? null,
    fromAddress: sender?.address || "",
    fromName: sender?.name || "",
    replyTo: addresses(parsed.replyTo)[0]?.address ?? null,
    toAddresses: addresses(parsed.to).map((item) => item.address),
    ccAddresses: addresses(parsed.cc).map((item) => item.address),
    otherRecipients: [...addresses(parsed.bcc).map((item) => item.address), ...forwardRecipients],
    subject: clean(parsed.subject || "", 2000),
    date: parsed.date && Number.isFinite(parsed.date.getTime()) ? parsed.date : null,
  };
}

type Headers = Awaited<ReturnType<typeof readInboundHeaders>>;
type Direction = "INBOUND" | "OUTBOUND";

export function belongsToMailbox(headers: Headers, account: string, imapUser: string, direction: Direction) {
  const identity = account.trim().toLowerCase();
  if (direction === "OUTBOUND") return headers.fromAddress === identity;
  if (imapUser.trim().toLowerCase() === identity) return true;
  return [...headers.toAddresses, ...headers.ccAddresses, ...headers.otherRecipients].includes(identity);
}

export type InboundAttachment = { filename: string; mimeType: string; size: number; content: Uint8Array<ArrayBuffer> };
export type InboundMessage = {
  messageId: string; inReplyTo: string | null; references: string[];
  direction: Direction; fromAddress: string; fromName: string; replyTo: string | null;
  toAddresses: string[]; ccAddresses: string[]; subject: string; occurredAt: Date;
  isRead: boolean; body: string; attachments: InboundAttachment[];
};

export async function readInboundMessage(
  headers: Headers,
  raw: Buffer | null,
  sourceKey: string,
  direction: Direction,
  internalDate: Date,
  seen: boolean,
): Promise<InboundMessage> {
  const message: InboundMessage = {
    inReplyTo: headers.inReplyTo, references: headers.references, fromAddress: headers.fromAddress, fromName: headers.fromName,
    replyTo: headers.replyTo, toAddresses: headers.toAddresses, ccAddresses: headers.ccAddresses, subject: headers.subject,
    messageId: headers.messageId || `sha256:${createHash("sha256").update(raw || sourceKey).digest("hex")}`,
    direction, occurredAt: headers.date || internalDate, isRead: direction === "OUTBOUND" || seen,
    body: "", attachments: [],
  };
  if (!raw) {
    message.body = "[This message exceeds the 25 MiB import limit. Open the original mailbox for its body and attachments.]";
    return message;
  }
  try {
    const parsed = await simpleParser(raw, {
      skipHtmlToText: true, skipTextToHtml: true, skipTextLinks: true, keepCidLinks: true,
    });
    const text = parsed.text?.trim() ? parsed.text : parsed.html ? htmlToText(parsed.html, {
      wordwrap: false, limits: { maxDepth: 60, maxChildNodes: 10000, maxInputLength: 2_000_000 },
      selectors: [{ selector: "img", format: "skip" }],
    }) : "";
    const body = text.replace(/\u0000/g, "");
    const truncated = body.length > BODY_CHARACTER_LIMIT || (!parsed.text?.trim() && parsed.html && parsed.html.length > 2_000_000);
    message.body = body.slice(0, BODY_CHARACTER_LIMIT).toWellFormed() + (truncated ? "\n\n[Body shortened. Open the original mailbox to read the complete message.]" : "");
    if (parsed.attachments.length > ATTACHMENT_LIMIT) {
      message.body += `\n\n[Showing the first ${ATTACHMENT_LIMIT} of ${parsed.attachments.length} attachments. The original mailbox has the remaining files.]`;
    }
    message.attachments = parsed.attachments.slice(0, ATTACHMENT_LIMIT).map((item, index) => ({
      filename: clean(item.filename || `attachment-${index + 1}`, 220).replace(/[/\\]/g, "_") || "attachment",
      mimeType: clean(item.contentType || "application/octet-stream", 160),
      size: item.content.length,
      content: new Uint8Array(item.content),
    }));
  } catch {
    message.body = "[This message could not be decoded. Open the original mailbox for its body and attachments.]";
  }
  return message;
}
