import { mailboxAddress } from "@/lib/mailbox/config";
import { json, mailboxRequest } from "@/lib/mailbox/http";
import { readThread, threadKey } from "@/lib/mailbox/queries";

export function GET(request: Request) {
  return mailboxRequest(request, async () => {
    const params = new URL(request.url).searchParams;
    const target = params.get("target") ?? undefined;
    if (target !== undefined && !/^[a-z\d_-]{1,128}$/i.test(target)) {
      return json({ error: "无效的邮件定位。" }, 400);
    }
    return json(await readThread(mailboxAddress(), threadKey(params.get("key")), params.get("before"), target));
  });
}
