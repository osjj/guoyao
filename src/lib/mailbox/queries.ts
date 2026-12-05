import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";
import { MailboxHttpError } from "./http";
import { getSavedMailboxSmtp, type MailboxConfig } from "./config";
import type { MailboxItem, MailboxList, MailboxRow } from "./types";
import { renderMailboxHtml } from "./rich-content";
import { displayStatus, inquiryNoticeId, mailSendSource, siteInquirySenderName, type InquiryNotice } from "./status";

const pageSize = 20;
const detailPageSize = 50;

const mailFields = {
  id: true, messageId: true, requestId: true, threadKey: true, subject: true, body: true,
  bodyHtml: true, fromAddress: true, fromName: true, toAddresses: true,
  ccAddresses: true, rejectedAddresses: true, replyTo: true, direction: true, status: true, occurredAt: true,
  attachments: { select: { id: true, filename: true, mimeType: true, size: true, contentId: true } },
} satisfies Prisma.MailMessageSelect;

type MailboxQueryRow = Omit<MailboxRow, "occurredAt" | "siteInquiry" | "sendSource"> & {
  occurredAt: Date;
  deliveryAt: Date | null;
  messageId: string;
  requestId: string | null;
  notice: InquiryNotice | null;
};

async function verifiedInquiryNotices<T extends InquiryNotice>(notices: readonly T[], account: string, sender: string | null) {
  const from = [account, sender, process.env.SMTP_FROM].flatMap((address) => address?.trim() ? [address.trim().toLowerCase()] : []);
  const notificationRecipient = process.env.INQUIRY_NOTIFICATION_EMAIL?.trim().toLowerCase();
  const scope = { from, to: notificationRecipient ? [...from, notificationRecipient] : from, siteUrl: getSiteUrl() };
  const candidates = new Map<T, string>();
  for (const notice of notices) {
    const id = inquiryNoticeId(notice, scope);
    if (id) candidates.set(notice, id);
  }
  if (!candidates.size) return new Set<T>();

  const records = await prisma.inquiry.findMany({
    where: { id: { in: [...new Set(candidates.values())] } }, select: { id: true, email: true },
  });
  const emails = new Map(records.map((record) => [record.id, record.email.toLowerCase()]));
  return new Set([...candidates].filter(([notice, id]) => notice.replyTo?.toLowerCase() === emails.get(id)).map(([notice]) => notice));
}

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
  const sent = folder === "sent";
  const direction = sent ? "OUTBOUND" : "INBOUND";
  const delivery = Prisma.raw(sent ? "last" : "recent");
  const notice = Prisma.raw(sent ? "last" : "activity");
  const recentActivity = sent ? Prisma.empty : Prisma.sql`
    CROSS JOIN LATERAL (SELECT m.direction, m.status, m."occurredAt", m."rejectedAddresses"
      FROM ${messages} m WHERE m.account = ${config.account} AND m."threadKey" = matches."threadKey"
      ORDER BY m."occurredAt" DESC, m.id DESC LIMIT 1) recent`;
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
  const rows = await prisma.$queryRaw<MailboxQueryRow[]>`
    WITH matches AS (
      SELECT m."threadKey", max(m."occurredAt") AS latest FROM ${messages} m
      WHERE ${visible} ${search} GROUP BY m."threadKey" ORDER BY latest DESC, m."threadKey"
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
    )
    SELECT last.id, matches."threadKey", last.subject, left(last.body, 180) AS preview,
      last."occurredAt", last.status, last."messageId", last."requestId", stats.count, stats.unread,
      stats."hasAttachments", stats."hasInbound", activity.direction AS "activityDirection",
      CASE WHEN ${delivery}.direction = 'OUTBOUND' THEN ${delivery}.status END AS "deliveryStatus",
      CASE WHEN ${delivery}.direction = 'OUTBOUND' THEN ${delivery}."occurredAt" END AS "deliveryAt",
      (${delivery}.direction = 'OUTBOUND' AND ${delivery}.status = 'SENT'
        AND cardinality(${delivery}."rejectedAddresses") > 0) AS "partialAcceptance",
      CASE WHEN ${notice}."fromName" = ${siteInquirySenderName} AND ${notice}.status IN ('RECEIVED', 'SENT') THEN
        jsonb_build_object('fromAddress', ${notice}."fromAddress", 'fromName', ${notice}."fromName",
          'replyTo', ${notice}."replyTo", 'toAddresses', ${notice}."toAddresses", 'ccAddresses', ${notice}."ccAddresses",
          'subject', ${notice}.subject, 'body', left(${notice}.body, 8000)) END AS notice,
      CASE WHEN last.direction = 'OUTBOUND' THEN array_to_string(last."toAddresses", ', ')
        ELSE coalesce(nullif(last."fromName", ''), last."fromAddress") END AS contact
    FROM matches
    CROSS JOIN LATERAL (SELECT m.* FROM ${messages} m WHERE m.account = ${config.account}
      AND m."threadKey" = matches."threadKey" AND m.direction::text = ${direction}
      ORDER BY m."occurredAt" DESC, m.id DESC LIMIT 1) last
    ${recentActivity}
    LEFT JOIN LATERAL (SELECT m.* FROM ${messages} m WHERE m.account = ${config.account} AND m."threadKey" = matches."threadKey"
      AND ((m.direction = 'INBOUND' AND m.status = 'RECEIVED') OR (m.direction = 'OUTBOUND' AND m.status = 'SENT'))
      ORDER BY m."occurredAt" DESC, m.id DESC LIMIT 1) activity ON true
    CROSS JOIN LATERAL (SELECT count(*)::int AS count, bool_or(m.direction = 'INBOUND' AND NOT m."isRead") AS unread,
        bool_or(m.direction = 'INBOUND') AS "hasInbound",
        bool_or(EXISTS(SELECT 1 FROM ${files} a WHERE a."messageId" = m.id)) AS "hasAttachments"
      FROM ${messages} m WHERE m.account = ${config.account} AND m."threadKey" = matches."threadKey") stats
    ORDER BY matches.latest DESC, matches."threadKey"`;
  const notices = rows.flatMap((row) => row.notice ? [row.notice] : []);
  const verifiedNotices = await verifiedInquiryNotices(notices, config.account, config.smtp?.from ?? null);
  const now = Date.now();
  return {
    items: rows.map(({ notice, deliveryAt, deliveryStatus, requestId, messageId, ...row }) => ({
      ...row, status: displayStatus(row, now), occurredAt: row.occurredAt.toISOString(),
      siteInquiry: Boolean(notice && verifiedNotices.has(notice)),
      sendSource: sent ? mailSendSource({ requestId, messageId, threadKey: row.threadKey }) : null,
      deliveryStatus: deliveryAt && deliveryStatus ? displayStatus({ status: deliveryStatus, occurredAt: deliveryAt }, now) : null,
    })),
    total, pages, page, unread: unread[0].count, account: config.account, senderAddress: config.smtp?.from ?? null,
    canSend: Boolean(config.smtp), canSync: Boolean(config.imap), lastSync: synced?.updatedAt.toISOString() || null,
  };
}

export function threadKey(value: unknown) {
  if (typeof value !== "string" || value.length > 1500 || !value) throw new MailboxHttpError(400, "Invalid conversation.");
  return value;
}

export async function readThread(account: string, key: string, before: string | null, targetId?: string) {
  const where = { account, threadKey: key };
  const anchor = before ? await prisma.mailMessage.findFirst({ where: { ...where, id: before }, select: { occurredAt: true, id: true } }) : null;
  if (before && !anchor) throw new MailboxHttpError(400, "Invalid message page.");
  const page = await prisma.mailMessage.findMany({
    where: { ...where, ...(anchor && { OR: [{ occurredAt: { lt: anchor.occurredAt } }, { occurredAt: anchor.occurredAt, id: { lt: anchor.id } }] }) },
    orderBy: [{ occurredAt: "desc" }, { id: "desc" }], take: detailPageSize + 1, select: mailFields,
  });
  if (!page.length && !before) throw new MailboxHttpError(404, "Conversation not found.");
  const retained = page.slice(0, detailPageSize).reverse();
  const target = !before && targetId && !retained.some((item) => item.id === targetId)
    ? page.find((item) => item.id === targetId) ?? await prisma.mailMessage.findFirst({ where: { ...where, id: targetId }, select: mailFields })
    : null;
  const candidates = target ? [...retained, target] : retained;
  const notices = candidates.filter((message) => message.fromName === siteInquirySenderName && ["RECEIVED", "SENT"].includes(message.status));
  const smtp = notices.length ? await getSavedMailboxSmtp().catch(() => null) : null;
  const verifiedNotices = await verifiedInquiryNotices(notices, account, smtp?.from ?? null);
  const now = Date.now();
  function serializeMessage(item: (typeof retained)[number]): MailboxItem {
    const { bodyHtml, attachments, requestId, messageId, threadKey, ...message } = item;
    return {
      ...message,
      status: displayStatus(message, now),
      occurredAt: message.occurredAt.toISOString(),
      siteInquiry: verifiedNotices.has(item),
      sendSource: message.direction === "OUTBOUND" ? mailSendSource({ requestId, messageId, threadKey }) : null,
      // Only attachment IDs from this message may replace its original MIME cid: links.
      previewHtml: message.direction === "OUTBOUND" && bodyHtml ? renderMailboxHtml(bodyHtml, attachments) || null : null,
      attachments: attachments.map(({ id, filename, mimeType, size }) => ({ id, filename, mimeType, size })),
    };
  }
  return {
    messages: retained.map(serializeMessage),
    ...(target && { targetMessage: serializeMessage(target) }),
    nextBefore: page.length > detailPageSize ? retained[0].id : null,
  };
}
