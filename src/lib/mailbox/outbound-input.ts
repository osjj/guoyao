import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { z } from "zod";
import { verifiedInlineImageMime } from "./inline-image";
import { inlineContentId, maxMailboxHtmlLength, renderDeliveryHtml, sanitizeOutboundHtml } from "./rich-content";
import { mailSignatureLogoCid, mailSignatureLogoPath } from "./signature";

export class OutboundError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "OutboundError";
  }
}

const maxFiles = 10;
const maxAttachmentBytes = 10 * 1024 * 1024;
const controlCharacter = /[\u0000-\u001f\u007f]/u;
const email = z.email().max(254);

function textField(form: FormData, name: string, limit: number): string {
  const value = form.get(name) ?? "";
  if (typeof value !== "string" || value.length > limit) {
    throw new OutboundError(400, `Check the ${name} field. The limit is ${limit.toLocaleString("en-US")} characters.`);
  }
  return value.trim();
}

function addresses(value: string) {
  if (!value) return [];
  const recipients = value.split(/[,;]/).map((part) => part.trim()).filter(Boolean);
  if (recipients.some((part) => !email.safeParse(part).success)) {
    throw new OutboundError(400, "Enter valid email addresses separated by commas.");
  }
  return [...new Set(recipients.map((part) => {
    const at = part.lastIndexOf("@");
    return part.slice(0, at + 1) + part.slice(at + 1).toLowerCase();
  }))];
}

async function readAttachments(form: FormData, referenced: ReadonlySet<string>) {
  const files: { file: File; contentId: string | null }[] = [];
  const supplied = new Set<string>();
  let bytes = 0;
  for (const [name, file] of form.entries()) {
    const inline = name.startsWith("inline:");
    if (!inline && name !== "attachments") continue;
    if (typeof file === "string") throw new OutboundError(400, "Choose files to attach.");
    if (!inline && !file.name && !file.size) continue;
    const contentId = inline ? inlineContentId(name.slice(7)) : null;
    if (inline) {
      if (!contentId || supplied.has(contentId) || !referenced.has(contentId)) {
        throw new OutboundError(400, "An inline image does not match the message. Remove it and insert it again.");
      }
      supplied.add(contentId);
    }
    files.push({ file, contentId });
    bytes += file.size;
  }
  if (files.length > maxFiles) throw new OutboundError(400, "Choose at most 10 attachments and inline images in total.");
  if (bytes > maxAttachmentBytes) throw new OutboundError(413, "Attachments and inline images must total 10 MiB or less.");
  if (supplied.size !== referenced.size) throw new OutboundError(400, "An inline image is missing. Insert it again before sending.");

  const attachments = [];
  for (const { file, contentId } of files) {
    const filename = (file.name.split(/[\\/]/).pop() || "attachment").slice(0, 200);
    if (controlCharacter.test(filename)) throw new OutboundError(400, "Rename the attachment before sending.");
    const content = new Uint8Array(await file.arrayBuffer());
    let mimeType = /^[a-z\d.+-]+\/[a-z\d.+-]+$/i.test(file.type) && file.type.length <= 127 ? file.type : "application/octet-stream";
    if (contentId) {
      const verified = await verifiedInlineImageMime(content);
      if (!verified || (mimeType !== "application/octet-stream" && mimeType.toLowerCase() !== verified)) {
        throw new OutboundError(400, "Insert a valid PNG, JPEG, GIF or WebP image (up to 64 megapixels across its frames).");
      }
      mimeType = verified;
    }
    attachments.push({ filename, mimeType, size: content.length, content, contentId });
  }
  return attachments;
}

export async function parseOutboundForm(form: FormData) {
  const requestId = textField(form, "requestId", 36);
  if (!z.uuid().safeParse(requestId).success) throw new OutboundError(400, "Reopen the composer and try again.");
  const to = addresses(textField(form, "to", 16000));
  const cc = addresses(textField(form, "cc", 16000)).filter((address) => !to.includes(address));
  if (!to.length || to.length + cc.length > 50) throw new OutboundError(400, "Enter at least one To address and at most 50 recipients in total.");
  const subject = textField(form, "subject", 300);
  const rawHtml = textField(form, "bodyHtml", maxMailboxHtmlLength);
  if (rawHtml.includes("\u0000")) throw new OutboundError(400, "The formatted body contains an invalid character.");
  const rich = rawHtml ? sanitizeOutboundHtml(rawHtml) : null;
  if (rich?.invalidCid) throw new OutboundError(400, "An inline image reference is invalid. Insert the image again.");
  if (rich && rich.html.length > maxMailboxHtmlLength) throw new OutboundError(400, "Shorten the formatted message before sending.");
  const plain = textField(form, "body", 100000).replace(/\r\n?/g, "\n");
  const body = rich ? rich.text : plain;
  if (!subject || controlCharacter.test(subject)) throw new OutboundError(400, "Enter a single-line subject.");
  if (!body || body.includes("\u0000")) throw new OutboundError(400, "Enter a message before sending.");
  if (body.length > 100000) throw new OutboundError(400, "The message body can contain up to 100,000 characters.");
  const replyToId = textField(form, "replyToId", 128) || null;
  const attachments = await readAttachments(form, rich?.contentIds ?? new Set());
  // Keep the trusted runtime asset statically traceable by Next.js output tracing.
  const signatureLogo = rich?.hasSignatureLogo ? await readFile(join(process.cwd(), "public/brand/guoyao-signature-v1.png")) : null;
  // Keep the shape and field order of legacy plain-text request hashes on retries after an upgrade.
  const digest = createHash("sha256").update(JSON.stringify({
    to, cc, subject, body, replyToId,
    ...(rich && { bodyHtml: rich.html }),
    files: attachments.map(({ filename, mimeType, content, contentId }) => {
      const entry = [filename, mimeType, createHash("sha256").update(content).digest("hex")];
      if (contentId) entry.push(contentId);
      return entry;
    }),
  })).digest("hex");
  return { requestId, requestHash: digest, to, cc, subject, body, bodyHtml: rich?.html ?? null, attachments, signatureLogo, replyToId };
}

export function mailboxMimeContent(input: Awaited<ReturnType<typeof parseOutboundForm>>) {
  const attachments = input.attachments.map((file) => ({
    filename: file.filename, contentType: file.mimeType, content: Buffer.from(file.content),
    ...(file.contentId && { cid: file.contentId, contentDisposition: "inline" as const }),
  }));
  if (input.signatureLogo) {
    attachments.push({
      filename: basename(mailSignatureLogoPath), contentType: "image/png", content: Buffer.from(input.signatureLogo),
      cid: mailSignatureLogoCid, contentDisposition: "inline",
    });
  }
  return {
    text: input.body,
    html: input.bodyHtml ? renderDeliveryHtml(input.bodyHtml) : undefined,
    attachments,
  };
}

export function replyHeaders(parent: { messageId: string; references: string[] } | null) {
  const validId = (id: string) => id.length <= 998 && /^<[^<>@\s\x00-\x1f\x7f]+@[^<>@\s\x00-\x1f\x7f]+>$/u.test(id);
  if (!parent || !validId(parent.messageId)) return { inReplyTo: null, references: [] as string[] };
  const ancestors = [...new Set(parent.references.filter((id) => validId(id) && id !== parent.messageId))];
  // Preserve the root and recent references on long-running conversations.
  const recent = ancestors.length > 20 ? [ancestors[0], ...ancestors.slice(-19)] : ancestors;
  return { inReplyTo: parent.messageId, references: [...recent, parent.messageId] };
}

export function smtpFailureStatus(error: unknown): "FAILED" | "UNKNOWN" {
  if (!error || typeof error !== "object") return "UNKNOWN";
  const smtp = error as { code?: string; responseCode?: number; timeoutType?: string };
  if (smtp.responseCode && smtp.responseCode >= 400 && smtp.responseCode < 600) return "FAILED";
  if (["EAUTH", "EDNS", "EENVELOPE", "ETLS", "ECONNREFUSED", "ENOTFOUND"].includes(smtp.code || "")) return "FAILED";
  if (smtp.timeoutType === "CONNECTION_TIMEOUT" || smtp.timeoutType === "GREETING_TIMEOUT") return "FAILED";
  // A disconnect or socket timeout can occur after the server accepted DATA.
  return "UNKNOWN";
}
