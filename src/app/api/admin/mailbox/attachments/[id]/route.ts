import { prisma } from "@/lib/prisma";
import { mailboxAddress } from "@/lib/mailbox/config";
import { mailboxRequest, json } from "@/lib/mailbox/http";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return mailboxRequest(request, async () => {
    const { id } = await context.params;
    const file = await prisma.mailAttachment.findFirst({
      where: { id, message: { account: mailboxAddress() } }, select: { content: true, filename: true },
    });
    if (!file) return json({ error: "Attachment not found." }, 404);
    const name = file.filename.replace(/[\\/\u0000-\u001f\u007f]/g, "_").slice(0, 200).toWellFormed() || "attachment";
    const encoded = encodeURIComponent(name).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16));
    return new Response(new Uint8Array(file.content), { headers: {
      "Content-Disposition": "attachment; filename=\"attachment\"; filename*=UTF-8''" + encoded,
      "Content-Type": "application/octet-stream", "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox", "Cache-Control": "private, no-store",
    } });
  });
}
