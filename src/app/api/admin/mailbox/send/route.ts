import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mailboxAddress, resolveMailboxConfig } from "@/lib/mailbox/config";
import { boundedBody, json, mailboxRequest } from "@/lib/mailbox/http";
import { OutboundError, sendMailboxMessage } from "@/lib/mailbox/outbound";
import { displayStatus } from "@/lib/mailbox/status";

export const maxDuration = 60;

export function GET(request: Request) {
  return mailboxRequest(request, async () => {
    const id = z.uuid().safeParse(new URL(request.url).searchParams.get("requestId"));
    if (!id.success) return json({ error: "无效的发送编号。" }, 400);
    const attempt = await prisma.mailMessage.findFirst({
      where: { account: mailboxAddress(), direction: "OUTBOUND", requestId: id.data },
      select: { id: true, threadKey: true, status: true, rejectedAddresses: true, occurredAt: true },
    });
    if (!attempt) return json({ status: "NOT_FOUND" });
    const { id: messageId, threadKey, rejectedAddresses } = attempt;
    return json({ id: messageId, threadKey, rejectedAddresses, status: displayStatus(attempt) });
  });
}

export function POST(request: Request) {
  return mailboxRequest(request, async () => {
    if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) return json({ error: "Use the mailbox composer to send a message." }, 415);
    // Allow multipart overhead and UTF-8 text / HTML alongside the 10 MiB file allowance.
    const body = await boundedBody(request, 13 * 1024 * 1024);
    let form: FormData;
    try { form = await body.formData(); } catch { return json({ error: "Invalid message upload." }, 400); }
    try { return json(await sendMailboxMessage(form, await resolveMailboxConfig())); }
    catch (error) {
      if (error instanceof OutboundError) return json({ error: error.message }, error.status);
      throw error;
    }
  });
}
