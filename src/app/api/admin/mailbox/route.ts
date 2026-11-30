import { resolveMailboxConfig } from "@/lib/mailbox/config";
import { json, mailboxRequest } from "@/lib/mailbox/http";
import { listMailbox } from "@/lib/mailbox/queries";

export function GET(request: Request) {
  return mailboxRequest(request, async () => json(await listMailbox(await resolveMailboxConfig(), new URL(request.url).searchParams)));
}
