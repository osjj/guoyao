import { resolveMailboxConfig } from "@/lib/mailbox/config";
import { boundedBody, json, mailboxRequest } from "@/lib/mailbox/http";
import { OutboundError, sendMailboxMessage } from "@/lib/mailbox/outbound";

export const maxDuration = 60;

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
