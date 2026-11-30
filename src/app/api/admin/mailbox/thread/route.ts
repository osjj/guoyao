import { mailboxAddress } from "@/lib/mailbox/config";
import { json, mailboxRequest } from "@/lib/mailbox/http";
import { readThread, threadKey } from "@/lib/mailbox/queries";

export function GET(request: Request) {
  return mailboxRequest(request, async () => {
    const params = new URL(request.url).searchParams;
    return json(await readThread(mailboxAddress(), threadKey(params.get("key")), params.get("before")));
  });
}
