import "server-only";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import type { MailboxConfig } from "./config";
import { OutboundError, parseOutboundForm, replyHeaders, smtpFailureStatus } from "./outbound-input";

export { OutboundError } from "./outbound-input";

const receiptSelect = { id: true, threadKey: true, status: true, rejectedAddresses: true } as const;
const attemptSelect = { ...receiptSelect, account: true, requestHash: true, occurredAt: true } as const;

async function existingReceipt(requestId: string, requestHash: string, account: string) {
  const attempt = await prisma.mailMessage.findUnique({ where: { requestId }, select: attemptSelect });
  if (!attempt) return null;
  if (attempt.requestHash !== requestHash || attempt.account !== account) {
    throw new OutboundError(409, "This send request already belongs to a different message. Reopen the composer before sending.");
  }
  if (attempt.status === "SENDING" && Date.now() - attempt.occurredAt.getTime() > 10 * 60 * 1000) {
    // A worker can stop after SMTP acceptance. A later request may inspect, but must not deliver again.
    await prisma.mailMessage.updateMany({ where: { id: attempt.id, status: "SENDING" }, data: { status: "UNKNOWN" } });
    return prisma.mailMessage.findUniqueOrThrow({ where: { id: attempt.id }, select: receiptSelect });
  }
  const { id, threadKey, status, rejectedAddresses } = attempt;
  return { id, threadKey, status, rejectedAddresses };
}

export async function sendMailboxMessage(formData: FormData, config: MailboxConfig) {
  const input = await parseOutboundForm(formData);
  const previous = await existingReceipt(input.requestId, input.requestHash, config.account);
  if (previous) return previous;
  const smtp = config.smtp;
  if (!smtp) throw new OutboundError(422, "Configure the Guoyao SMTP sender before sending.");
  const expectedSender = formData.get("expectedSender");
  if (expectedSender !== null && (typeof expectedSender !== "string" || expectedSender.toLowerCase() !== smtp.from.toLowerCase())) {
    throw new OutboundError(422, "The sending address has changed. Refresh the mailbox and review the From address before sending.");
  }
  const parent = input.replyToId ? await prisma.mailMessage.findFirst({
    where: { id: input.replyToId, account: config.account },
    select: { messageId: true, threadKey: true, references: true },
  }) : null;
  if (input.replyToId && !parent) throw new OutboundError(404, "The message you are replying to is unavailable.");
  const messageId = `<${randomUUID()}@${smtp.from.split("@").pop()!.toLowerCase()}>`;
  const threadKey = parent?.threadKey ?? messageId;
  const headers = replyHeaders(parent);

  let id: string;
  try {
    // The request key and private attachment bytes commit together, before any SMTP call.
    const reserved = await prisma.mailMessage.create({
      data: {
        account: config.account, messageId, threadKey, ...headers,
        requestId: input.requestId, requestHash: input.requestHash, direction: "OUTBOUND", status: "SENDING",
        fromName: "Guoyao Metal", fromAddress: smtp.from, toAddresses: input.to, ccAddresses: input.cc,
        subject: input.subject, body: input.body, occurredAt: new Date(), isRead: true,
        attachments: { create: input.attachments },
      }, select: { id: true },
    });
    id = reserved.id;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      const receipt = await existingReceipt(input.requestId, input.requestHash, config.account);
      if (receipt) return receipt;
    }
    throw error;
  }

  let status: "SENT" | "FAILED" | "UNKNOWN";
  let rejectedAddresses: string[] = [];
  try {
    const transport = nodemailer.createTransport({
      host: smtp.host, port: smtp.port, secure: smtp.secure, requireTLS: !smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
      connectionTimeout: 10000, greetingTimeout: 10000, dnsTimeout: 10000, socketTimeout: 30000,
      disableFileAccess: true, disableUrlAccess: true,
    });
    const result = await transport.sendMail({
      messageId, from: { name: "Guoyao Metal", address: smtp.from },
      to: input.to, cc: input.cc, subject: input.subject, text: input.body,
      inReplyTo: headers.inReplyTo ?? undefined, references: headers.references,
      attachments: input.attachments.map((file) => ({
        filename: file.filename, contentType: file.mimeType, content: Buffer.from(file.content),
      })),
    });
    status = result.accepted.length ? "SENT" : "FAILED";
    rejectedAddresses = result.rejected;
  } catch (error) {
    status = smtpFailureStatus(error);
  }

  try {
    // A concurrent IMAP Sent import can confirm acceptance while SMTP is awaiting its response.
    await prisma.mailMessage.updateMany({
      where: { id, ...(status !== "SENT" && { status: { not: "SENT" } }) },
      data: { status, rejectedAddresses },
    });
    return await prisma.mailMessage.findUniqueOrThrow({ where: { id }, select: receiptSelect });
  } catch {
    // The reservation still blocks delivery on retry if persisting the final receipt failed.
    throw new OutboundError(503, "The delivery result could not be recorded. Check the sent mailbox before starting another send.");
  }
}
