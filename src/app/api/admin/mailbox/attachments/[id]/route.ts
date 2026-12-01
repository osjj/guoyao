import { prisma } from "@/lib/prisma";
import { mailboxAddress } from "@/lib/mailbox/config";
import { mailboxRequest, json } from "@/lib/mailbox/http";
import { verifiedInlineImageMime } from "@/lib/mailbox/inline-image";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return mailboxRequest(request, async () => {
    const { id } = await context.params;
    const inline = new URL(request.url).searchParams.get("inline") === "1";
    const file = await prisma.mailAttachment.findFirst({
      where: {
        id, message: { account: mailboxAddress(), ...(inline && { direction: "OUTBOUND" }) },
        ...(inline && { contentId: { not: null } }),
      },
      select: { content: true, filename: true, mimeType: true },
    });
    if (!file) return json({ error: "Attachment not found." }, 404);
    let type = "application/octet-stream";
    if (inline) {
      const verified = await verifiedInlineImageMime(file.content);
      if (!verified || verified !== file.mimeType) return json({ error: "Image preview unavailable." }, 415);
      type = verified;
    }
    const name = file.filename.replace(/[\\/\u0000-\u001f\u007f]/g, "_").slice(0, 200).toWellFormed() || "attachment";
    const encoded = encodeURIComponent(name).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16));
    return new Response(new Uint8Array(file.content), { headers: {
      "Content-Disposition": (inline ? "inline" : "attachment") + "; filename=\"attachment\"; filename*=UTF-8''" + encoded,
      "Content-Type": type, "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox", "Cache-Control": "private, no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
    } });
  });
}
