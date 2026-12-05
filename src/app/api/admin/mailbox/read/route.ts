import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mailboxAddress } from "@/lib/mailbox/config";
import { json, jsonBody, mailboxRequest } from "@/lib/mailbox/http";

export function POST(request: Request) {
  return mailboxRequest(request, async () => {
    const input = z.union([
      z.strictObject({ markAllRead: z.literal(true) }),
      z.object({ threadKey: z.string().min(1).max(1500), isRead: z.boolean() }),
    ]).safeParse(await jsonBody(request));
    if (!input.success) return json({ error: "Invalid read state." }, 400);
    const scope = { account: mailboxAddress(), direction: "INBOUND" as const };
    if ("markAllRead" in input.data) {
      await prisma.mailMessage.updateMany({ where: { ...scope, isRead: false }, data: { isRead: true } });
      return json({ ok: true });
    }
    await prisma.mailMessage.updateMany({
      where: { ...scope, threadKey: input.data.threadKey },
      data: { isRead: input.data.isRead },
    });
    return json({ ok: true });
  });
}
