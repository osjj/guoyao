import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { MailboxHttpError } from "./http";
import type { MailboxConfig } from "./config";
import type { MailboxList, MailboxRow, MailStatus } from "./types";
import { renderMailboxHtml } from "./rich-content";

const pageSize = 20;
const detailPageSize = 50;

function displayStatus(message: { status: MailStatus; occurredAt: Date }): MailStatus {
  return message.status === "SENDING" && Date.now() - message.occurredAt.getTime() > 600_000 ? "UNKNOWN" : message.status;
}
const mailFields = {
  id: true, subject: true, body: true, bodyHtml: true, fromAddress: true, fromName: true, toAddresses: true,
  ccAddresses: true, rejectedAddresses: true, replyTo: true, direction: true, status: true, occurredAt: true,
  attachments: { select: { id: true, filename: true, mimeType: true, size: true, contentId: true } },
} satisfies Prisma.MailMessageSelect;

function table(name: "MailMessage" | "MailAttachment") {
  // Raw queries need the same namespace as the Prisma adapter, including isolated test schemas.
  const schema = new URL(process.env.DATABASE_URL!).searchParams.get("schema") || "public";
  return Prisma.raw('"' + schema.replaceAll('"', '""') + '"."' + name + '"');
}

export async function listMailbox(config: MailboxConfig, params: URLSearchParams): Promise<MailboxList> {
  const folder = params.get("folder") || "inbox";
  const query = (params.get("q") || "").trim().slice(0, 200);
  const requested = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const messages = table("MailMessage");
  const files = table("MailAttachment");
  const direction = folder === "sent" ? "OUTBOUND" : "INBOUND";
  const visible = Prisma.sql`m."account" = ${config.account} AND m."direction"::text = ${direction}
    ${folder === "unread" ? Prisma.sql`AND NOT m."isRead"` : Prisma.empty}`;
  const search = query ? Prisma.sql`AND EXISTS (
    SELECT 1 FROM ${messages} s WHERE s."account" = m."account" AND s."threadKey" = m."threadKey"
    AND strpos(lower(concat_ws(' ', s.subject, s."fromName", s."fromAddress",
      array_to_string(s."toAddresses", ' '), array_to_string(s."ccAddresses", ' '), s.body)), lower(${query})) > 0
  )` : Prisma.empty;
  const [counts, unread, synced] = await Promise.all([
    prisma.$queryRaw<{ total: number }[]>`SELECT count(DISTINCT m."threadKey")::int AS total FROM ${messages} m WHERE ${visible} ${search}`,
    prisma.$queryRaw<{ count: number }[]>`SELECT count(DISTINCT "threadKey")::int FROM ${messages}
      WHERE account = ${config.account} AND "direction" = 'INBOUND' AND NOT "isRead"`,
    prisma.mailSyncCursor.findFirst({ where: { account: config.account }, orderBy: { updatedAt: "desc" }, select: { updatedAt: true } }),
  ]);
  const total = counts[0].total;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requested, pages);
  // Select one page of thread keys before reading message previews and attachment metadata.
  const rows = await prisma.$queryRaw<(Omit<MailboxRow, "occurredAt"> & { occurredAt: Date })[]>`
    WITH matches AS (
      SELECT m."threadKey", max(m."occurredAt") AS latest FROM ${messages} m
      WHERE ${visible} ${search} GROUP BY m."threadKey" ORDER BY latest DESC, m."threadKey"
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
    )
    SELECT last.id, matches."threadKey", last.subject, left(last.body, 180) AS preview,
      last."occurredAt", last.status, stats.count, stats.unread, stats."hasAttachments",
      CASE WHEN last.direction = 'OUTBOUND' THEN array_to_string(last."toAddresses", ', ')
        ELSE coalesce(nullif(last."fromName", ''), last."fromAddress") END AS contact
    FROM matches
    CROSS JOIN LATERAL (SELECT m.* FROM ${messages} m WHERE m.account = ${config.account}
      AND m."threadKey" = matches."threadKey" AND m.direction::text = ${direction}
      ORDER BY m."occurredAt" DESC, m.id DESC LIMIT 1) last
    CROSS JOIN LATERAL (SELECT count(*)::int AS count, bool_or(m.direction = 'INBOUND' AND NOT m."isRead") AS unread,
        bool_or(EXISTS(SELECT 1 FROM ${files} a WHERE a."messageId" = m.id)) AS "hasAttachments"
      FROM ${messages} m WHERE m.account = ${config.account} AND m."threadKey" = matches."threadKey") stats
    ORDER BY matches.latest DESC, matches."threadKey"`;
  return {
    items: rows.map((row) => ({ ...row, status: displayStatus(row), occurredAt: row.occurredAt.toISOString() })),
    total, pages, page, unread: unread[0].count, account: config.account, senderAddress: config.smtp?.from ?? null,
    canSend: Boolean(config.smtp), canSync: Boolean(config.imap), lastSync: synced?.updatedAt.toISOString() || null,
  };
}

export function threadKey(value: unknown) {
  if (typeof value !== "string" || value.length > 1500 || !value) throw new MailboxHttpError(400, "Invalid conversation.");
  return value;
}

export async function readThread(account: string, key: string, before: string | null) {
  const where = { account, threadKey: key };
  const anchor = before ? await prisma.mailMessage.findFirst({ where: { ...where, id: before }, select: { occurredAt: true, id: true } }) : null;
  if (before && !anchor) throw new MailboxHttpError(400, "Invalid message page.");
  const page = await prisma.mailMessage.findMany({
    where: { ...where, ...(anchor && { OR: [{ occurredAt: { lt: anchor.occurredAt } }, { occurredAt: anchor.occurredAt, id: { lt: anchor.id } }] }) },
    orderBy: [{ occurredAt: "desc" }, { id: "desc" }], take: detailPageSize + 1, select: mailFields,
  });
  if (!page.length && !before) throw new MailboxHttpError(404, "Conversation not found.");
  const retained = page.slice(0, detailPageSize).reverse();
  return {
    messages: retained.map(({ bodyHtml, attachments, ...message }) => ({
      ...message,
      status: displayStatus(message),
      // Only attachment IDs from this message may replace its original MIME cid: links.
      previewHtml: message.direction === "OUTBOUND" && bodyHtml ? renderMailboxHtml(bodyHtml, attachments) || null : null,
      attachments: attachments.map(({ id, filename, mimeType, size }) => ({ id, filename, mimeType, size })),
    })),
    nextBefore: page.length > detailPageSize ? retained[0].id : null,
  };
}
