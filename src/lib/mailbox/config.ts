import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { SALES_EMAIL } from "@/lib/site-identity";
import { incomingProviders, outgoingProviders, type MailChannel } from "./providers";
import { senderPolicyForConnection, smtpSenderAddress, type SenderPolicy } from "./sender-identity";

export type MailEndpoint = { host: string; port: number; secure: boolean; user: string; pass: string };
type StoredEndpoint = MailEndpoint & SenderPolicy;
export type MailboxConfig = {
  account: string;
  imap: (MailEndpoint & { sentFolder?: string }) | null;
  smtp: (MailEndpoint & { from: string }) | null;
};

export function mailboxAddress() {
  return z.email().parse((process.env.MAILBOX_ADDRESS?.trim() || SALES_EMAIL).toLowerCase());
}

export function environmentServer(channel: MailChannel) {
  const prefix = channel.toUpperCase();
  const env = process.env;
  const host = env[prefix + "_HOST"]?.trim();
  const port = Number(env[prefix + "_PORT"]?.trim() || (channel === "smtp" ? 587 : 993));
  const flag = env[prefix + "_SECURE"]?.trim();
  if (!host || !/^[a-z\d.:\-\[\]]+$/i.test(host) || !Number.isInteger(port) || port < 1 || port > 65535
    || (flag && flag !== "true" && flag !== "false")) return null;
  return { host, port, secure: flag ? flag === "true" : (port === 993 || port === 465) };
}

function encryptionKey() {
  const secret = process.env.MAILBOX_ENCRYPTION_KEY || process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("Mailbox encryption key unavailable.");
  return Buffer.from(hkdfSync("sha256", Buffer.from(secret), "guoyao-mailbox-v1", "connection credential", 32));
}

function seal(endpoint: StoredEndpoint, binding: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(binding));
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(endpoint), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64");
}

function unseal(value: string, binding: string): StoredEndpoint {
  const data = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  decipher.setAAD(Buffer.from(binding));
  return JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8"));
}

function smtpEndpoint(account: string, endpoint: StoredEndpoint) {
  return { ...endpoint, from: smtpSenderAddress(account, endpoint) };
}

export async function getSavedMailboxSmtp() {
  const account = mailboxAddress();
  const row = await prisma.mailConnection.findUnique({
    where: { account_channel: { account, channel: "smtp" } }, select: { encrypted: true },
  });
  return row ? smtpEndpoint(account, unseal(row.encrypted, account + "/smtp")) : null;
}

export async function resolveMailboxConfig(): Promise<MailboxConfig> {
  const account = mailboxAddress();
  const rows = await prisma.mailConnection.findMany({ where: { account } });
  function connection(channel: MailChannel): StoredEndpoint | null {
    const row = rows.find((entry) => entry.channel === channel);
    if (row) {
      try { return unseal(row.encrypted, account + "/" + channel); }
      catch { return null; } // Credentials can be reconnected after a key rotation.
    }
    if (channel === "smtp" && process.env.SMTP_FROM?.trim().toLowerCase() !== account) return null;
    const server = environmentServer(channel);
    const user = process.env[channel.toUpperCase() + "_USER"]?.trim();
    const pass = process.env[channel.toUpperCase() + "_PASS"];
    return server && user && pass ? { ...server, user, pass } : null;
  }
  const imap = connection("imap");
  let smtp: MailboxConfig["smtp"] = null;
  const outgoing = connection("smtp");
  if (outgoing) {
    try { smtp = smtpEndpoint(account, outgoing); }
    catch { /* A saved sender that no longer validates needs a new connection. */ }
  }
  return {
    account,
    imap: imap && { ...imap, sentFolder: process.env.IMAP_SENT_FOLDER?.trim() || undefined },
    smtp,
  };
}

export async function saveConnection(channel: MailChannel, provider: string, user: string, pass: string) {
  const account = mailboxAddress();
  const providers = channel === "imap" ? incomingProviders : outgoingProviders;
  const host = provider === "server" ? environmentServer(channel)
    : Object.hasOwn(providers, provider) ? providers[provider as keyof typeof providers] : null;
  if (!host) return false;
  const endpoint = { host: host.host, port: host.port, secure: host.secure, user, pass, ...senderPolicyForConnection(channel, provider, user) };
  const encrypted = seal(endpoint, account + "/" + channel);
  // Verify credentials before replacing a working connection. Neither check sends a message.
  if (channel === "smtp") {
    const { default: nodemailer } = await import("nodemailer");
    const transport = nodemailer.createTransport({
      host: endpoint.host, port: endpoint.port, secure: endpoint.secure, requireTLS: !endpoint.secure,
      auth: { user, pass }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 15000,
    });
    try { await transport.verify(); } finally { transport.close(); }
  } else {
    const { ImapFlow } = await import("imapflow");
    const client = new ImapFlow({
      host: endpoint.host, port: endpoint.port, secure: endpoint.secure, doSTARTTLS: endpoint.secure ? undefined : true, auth: { user, pass },
      logger: false, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 15000,
    });
    client.on("error", () => {}); // IMAP also emits socket failures separately from rejected promises.
    try { await client.connect(); await client.mailboxOpen("INBOX", { readOnly: true }); }
    finally { client.close(); }
  }
  await prisma.mailConnection.upsert({
    where: { account_channel: { account, channel } }, create: { account, channel, encrypted }, update: { encrypted },
  });
  return true;
}
