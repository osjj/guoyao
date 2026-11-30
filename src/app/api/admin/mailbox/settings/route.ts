import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { environmentServer, mailboxAddress, resolveMailboxConfig, saveConnection } from "@/lib/mailbox/config";
import { json, jsonBody, mailboxRequest } from "@/lib/mailbox/http";
import { InvalidMailboxSender } from "@/lib/mailbox/sender-identity";

const channel = z.enum(["imap", "smtp"]);

export function GET(request: Request) {
  return mailboxRequest(request, async () => {
    const config = await resolveMailboxConfig();
    const saved = await prisma.mailConnection.findMany({ where: { account: config.account }, select: { channel: true } });
    function describe(key: "imap" | "smtp") {
      const endpoint = config[key];
      return { host: endpoint?.host || null, customHost: environmentServer(key)?.host || null, saved: saved.some(row => row.channel === key) };
    }
    return json({ account: config.account, senderAddress: config.smtp?.from ?? null, imap: describe("imap"), smtp: describe("smtp") });
  });
}

export function POST(request: Request) {
  return mailboxRequest(request, async () => {
    const input = z.object({
      channel, provider: z.string().min(1).max(40),
      user: z.string().trim().min(1).max(320), pass: z.string().min(1).max(2048),
    }).safeParse(await jsonBody(request));
    if (!input.success) return json({ error: "Enter a provider, login and app password." }, 400);
    const { channel: key, provider, user, pass } = input.data;
    try {
      if (!await saveConnection(key, provider, user, pass)) return json({ error: "Choose one of the available providers." }, 400);
    } catch (error) {
      if (error instanceof InvalidMailboxSender) return json({ error: error.message }, 400);
      return json({ error: "Could not verify and save this connection. Check the provider, app password and server configuration." }, 422);
    }
    return json({ ok: true });
  });
}

export function DELETE(request: Request) {
  return mailboxRequest(request, async () => {
    const input = z.object({ channel }).safeParse(await jsonBody(request));
    if (!input.success) return json({ error: "Choose a connection." }, 400);
    await prisma.mailConnection.deleteMany({ where: { account: mailboxAddress(), channel: input.data.channel } });
    return json({ ok: true });
  });
}
