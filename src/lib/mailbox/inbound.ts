import { createHash, randomUUID } from "node:crypto";
import { ImapFlow } from "imapflow";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { MailboxConfig } from "./config";
import { belongsToMailbox, MAX_MIME_BYTES, readInboundHeaders, readInboundMessage, SYNC_HEADERS, type InboundMessage } from "./inbound-mime";
import { scanInboundUids } from "./inbound-scan";
import { isReplyToAdminMail } from "./inbound-replies";

export class InboundSyncError extends Error {}
const activeSyncs = new Set<string>();

async function confirmAdminSentCopy(db: Pick<Prisma.TransactionClient, "mailMessage">, account: string, messageId: string, from: string) {
  await db.mailMessage.updateMany({
    where: {
      account, messageId, fromAddress: { equals: from, mode: "insensitive" }, direction: "OUTBOUND",
      requestId: { not: null }, status: { in: ["SENDING", "UNKNOWN"] },
    },
    data: { status: "SENT" },
  });
}

async function storeMessage(tx: Prisma.TransactionClient, account: string, message: InboundMessage) {
  const { attachments, ...fields } = message;
  const links = [...message.references, ...(message.inReplyTo ? [message.inReplyTo] : [])];
  const parents = links.length ? await tx.mailMessage.findMany({
    where: { account, messageId: { in: links } }, select: { messageId: true, threadKey: true },
  }) : [];
  const byId = new Map(parents.map((parent) => [parent.messageId, parent.threadKey]));
  const threadKey = links.map((id) => byId.get(id)).find(Boolean) || links[0] || message.messageId;
  const id = randomUUID();
  const inserted = await tx.mailMessage.createMany({
    data: { ...fields, account, id, threadKey, status: message.direction === "INBOUND" ? "RECEIVED" : "SENT" },
    skipDuplicates: true,
  });
  if (!inserted.count) {
    if (message.direction === "OUTBOUND") await confirmAdminSentCopy(tx, account, message.messageId, message.fromAddress);
    return false;
  }
  if (attachments.length) await tx.mailAttachment.createMany({
    data: attachments.map((attachment) => ({ ...attachment, messageId: id })),
  });
  // Replies can arrive before their parent when the folders have different sync progress.
  if (threadKey !== message.messageId) await tx.mailMessage.updateMany({
    where: { account, threadKey: message.messageId }, data: { threadKey },
  });
  return true;
}

async function getCursor(account: string, folder: string, validity: string) {
  const key = { account_folder: { account, folder } };
  const cursor = await prisma.mailSyncCursor.upsert({
    where: key, create: { account, folder, uidValidity: validity, lastUid: 0 }, update: {},
  });
  if (cursor.uidValidity === validity) return Number(cursor.lastUid);
  // RFC 9051 UIDVALIDITY increases when a server invalidates its UID mapping.
  if (BigInt(cursor.uidValidity) < BigInt(validity)) {
    const reset = await prisma.mailSyncCursor.updateMany({
      where: { account, folder, uidValidity: cursor.uidValidity }, data: { uidValidity: validity, lastUid: 0 },
    });
    if (reset.count === 1) return 0;
  }
  throw new InboundSyncError("The mailbox changed during sync. Refresh and sync again.");
}

type Folder = { path: string; direction: "INBOUND" | "OUTBOUND" };
type ReceiveConfig = NonNullable<MailboxConfig["imap"]>;

async function syncFolder(client: ImapFlow, account: string, imap: ReceiveConfig, folder: Folder, deadline: number) {
  const lock = await client.getMailboxLock(folder.path, { readOnly: true });
  try {
    const selected = client.mailbox;
    if (!selected || !selected.readOnly || !selected.uidValidity || !Number.isInteger(selected.uidNext) || selected.uidNext < 1) {
      throw new InboundSyncError("The provider did not return a valid read-only mailbox. Sync again after checking the folder.");
    }
    const validity = String(selected.uidValidity);
    // Distinguish successive forwarding destinations for the same public sales address.
    const folderKey = createHash("sha256").update(JSON.stringify([imap.host.toLowerCase(), imap.port, imap.user, folder.path])).digest("hex");
    const from = await getCursor(account, folderKey, validity);
    const upper = selected.uidNext - 1;
    if (from >= upper) {
      await prisma.mailSyncCursor.updateMany({
        where: { account, folder: folderKey, uidValidity: validity, lastUid: from }, data: { updatedAt: new Date() },
      });
      return { imported: 0, hasMore: false };
    }
    const since = from === 0 ? new Date(Date.now() - 90 * 24 * 60 * 60_000) : undefined;
    const result = await client.search({ uid: `${from + 1}:${upper}`, ...(since ? { since } : {}) }, { uid: true, strict: true });
    if (!Array.isArray(result) || !client.usable) throw new InboundSyncError("The mailbox search was interrupted. Sync again to resume.");
    return await scanInboundUids(result, from, upper, () => Date.now() > deadline, async (uid) => {
      const header = await client.fetchOne(uid, { headers: SYNC_HEADERS, internalDate: true, flags: true, size: true }, { uid: true });
      if (!client.usable) throw new InboundSyncError("The mailbox connection closed. Sync again to resume.");
      if (!header) return { message: null, bytes: 0 }; // Expunged between search and fetch.
      if (!header.headers || header.uid !== uid || typeof header.size !== "number" || header.size < 0) {
        throw new InboundSyncError("Incomplete message headers. Sync again to resume.");
      }
      const metadata = await readInboundHeaders(header.headers);
      if (!belongsToMailbox(metadata, account, imap.user, folder.direction)) {
        if (folder.direction === "OUTBOUND") {
          // A shared provider's Sent folder may contain personal mail. Confirm only an existing
          // admin send by its own identity; never download or create a message on this path.
          if (metadata.messageId && metadata.fromAddress) await confirmAdminSentCopy(prisma, account, metadata.messageId, metadata.fromAddress);
          return { message: null, bytes: 0 };
        }
        const isBusinessReply = await isReplyToAdminMail(metadata.fromAddress, metadata.references, metadata.inReplyTo, (ids) =>
          prisma.mailMessage.findMany({
            where: { account, messageId: { in: ids } }, select: {
              messageId: true, direction: true, status: true, requestId: true, toAddresses: true,
              ccAddresses: true, rejectedAddresses: true, inReplyTo: true, references: true,
            },
          }),
        );
        if (!isBusinessReply) return { message: null, bytes: 0 };
      }
      let raw: Buffer | null = null;
      if (header.size <= MAX_MIME_BYTES) {
        // ImapFlow uses BODY.PEEK for source and headers, never setting the provider's Seen flag.
        const item = await client.fetchOne(uid, { source: { start: 0, maxLength: MAX_MIME_BYTES + 1 } }, { uid: true });
        if (!client.usable) throw new InboundSyncError("The mailbox connection closed during download. Sync again to resume.");
        if (!item) return { message: null, bytes: 0 };
        if (item.uid !== uid || !item.source || item.source.length !== header.size) {
          throw new InboundSyncError("A message download was incomplete. Sync again to resume.");
        }
        raw = item.source;
      }
      const internal = new Date(header.internalDate || Date.now());
      const date = Number.isFinite(internal.getTime()) ? internal : new Date();
      // Oversized messages without a Message-ID still deduplicate after UIDVALIDITY changes.
      const headerKey = createHash("sha256").update(header.headers).update(String(header.size)).digest("hex");
      const message = await readInboundMessage(metadata, raw, headerKey, folder.direction, date, header.flags?.has("\\Seen") ?? false);
      return { message, bytes: header.size };
    }, (previous, next, message) => prisma.$transaction(async (tx) => {
      const moved = await tx.mailSyncCursor.updateMany({
        where: { account, folder: folderKey, uidValidity: validity, lastUid: previous }, data: { lastUid: next },
      });
      if (moved.count !== 1) throw new InboundSyncError("Another sync advanced this mailbox. Refresh to see its progress.");
      return message ? storeMessage(tx, account, message) : false;
    }, { timeout: 30_000 }));
  } finally {
    lock.release();
  }
}

export async function syncMailbox({ account, imap }: MailboxConfig) {
  if (!imap) throw new InboundSyncError("Configure the incoming IMAP connection before syncing.");
  if (activeSyncs.has(account)) throw new InboundSyncError("A sync is already running for this mailbox. Refresh to see its progress.");
  const client = new ImapFlow({
    host: imap.host, port: imap.port, secure: imap.secure, doSTARTTLS: imap.secure ? undefined : true,
    auth: { user: imap.user, pass: imap.pass }, logger: false, disableAutoIdle: true,
    disableBinary: true, tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    connectionTimeout: 12_000, greetingTimeout: 10_000, socketTimeout: 20_000,
    maxLiteralSize: MAX_MIME_BYTES + 1, maxLineLength: 2_000_000, maxResponseSize: MAX_MIME_BYTES + 2_000_000,
  });
  const deadline = Date.now() + 40_000;
  const timer = setTimeout(() => client.close(), 60_000);
  activeSyncs.add(account);
  client.on("error", () => { /* Commands reject with provider failures; never expose raw credentials or error text. */ });
  try {
    await client.connect();
    const folders = await client.list();
    const sent = imap.sentFolder
      ? folders.find((item) => item.path === imap.sentFolder)
      : folders.find((item) => item.specialUse === "\\Sent") || folders.find((item) => /^(Sent|Sent Items|Sent Messages|Sent Mail|已发送|已发送邮件|已發送)$/i.test(item.name));
    const inbox = await syncFolder(client, account, imap, { path: "INBOX", direction: "INBOUND" }, deadline);
    if (!sent || sent.path.toUpperCase() === "INBOX") {
      return { ...inbox, warning: "Inbox synced. The provider's Sent folder could not be identified. Set its exact folder name to import sent mail." };
    }
    if (Date.now() >= deadline) return { ...inbox, hasMore: true };
    const sentResult = await syncFolder(client, account, imap, { path: sent.path, direction: "OUTBOUND" }, deadline);
    return { imported: inbox.imported + sentResult.imported, hasMore: inbox.hasMore || sentResult.hasMore };
  } catch (error) {
    if (error instanceof InboundSyncError) throw error;
    throw new InboundSyncError("Mailbox sync could not finish. Check the IMAP connection and try again. Completed messages are saved.");
  } finally {
    activeSyncs.delete(account);
    clearTimeout(timer);
    client.close();
  }
}
