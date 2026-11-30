import { resolveMailboxConfig } from "@/lib/mailbox/config";
import { json, mailboxRequest } from "@/lib/mailbox/http";
import { InboundSyncError, syncMailbox } from "@/lib/mailbox/inbound";

export const maxDuration = 90;

export function POST(request: Request) {
  return mailboxRequest(request, async () => {
    const config = await resolveMailboxConfig();
    if (!config.imap) return json({ error: "Connect an incoming mailbox first." }, 422);
    try { return json(await syncMailbox(config)); }
    catch (error) {
      if (error instanceof InboundSyncError) return json({ error: error.message }, 502);
      throw error;
    }
  });
}
