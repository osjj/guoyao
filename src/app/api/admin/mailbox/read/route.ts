import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mailboxAddress } from "@/lib/mailbox/config";
import { json, jsonBody, mailboxRequest } from "@/lib/mailbox/http";

export function POST(request: Request) {
  return mailboxRequest(request, async () => {
    const input = z.object({ threadKey: z.string().min(1).max(1500), isRead: z.boolean() }).safeParse(await jsonBody(request));
    if (!input.success) return json({ error: "Invalid read state." }, 400);
    await prisma.mailMessage.updateMany({
      where: { account: mailboxAddress(), threadKey: input.data.threadKey, direction: "INBOUND" },
      data: { isRead: input.data.isRead },
    });
    return json({ ok: true });
  });
}
