import "server-only";
import { getCurrentAdmin } from "@/lib/admin-auth";

export class MailboxHttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function mailboxRequest(request: Request, handle: () => Promise<Response>) {
  try {
    if (!await getCurrentAdmin()) return json({ error: "Sign in to your admin account." }, 401);
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      const host = request.headers.get("host") || new URL(request.url).host;
      if (!origin || URL.canParse(origin) === false || new URL(origin).host !== host ||
        request.headers.get("sec-fetch-site") === "cross-site") {
        return json({ error: "Open the mailbox on this site and try again." }, 403);
      }
    }
    return await handle();
  } catch (error) {
    if (error instanceof MailboxHttpError) return json({ error: error.message }, error.status);
    return json({ error: "The mailbox could not complete this request. Check the connection and database setup." }, 500);
  }
}

// Enforce a real streaming limit even for requests that omit Content-Length.
export async function boundedBody(request: Request, limit: number) {
  const tooLarge = () => new MailboxHttpError(413, "This request is too large.");
  if (Number(request.headers.get("content-length")) > limit) throw tooLarge();
  if (!request.body) throw new MailboxHttpError(400, "Missing request body.");
  const reader = request.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); throw tooLarge(); }
      chunks.push(new Uint8Array(value));
    }
  } finally { reader.releaseLock(); }
  return new Response(new Blob(chunks), { headers: { "Content-Type": request.headers.get("content-type") || "" } });
}

export async function jsonBody(request: Request): Promise<unknown> {
  const response = await boundedBody(request, 16384);
  try { return await response.json(); }
  catch { throw new MailboxHttpError(400, "Invalid JSON request."); }
}
