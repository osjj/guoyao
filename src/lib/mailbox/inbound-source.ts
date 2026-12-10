import type { ImapFlow } from "imapflow";
import { MAX_MIME_BYTES } from "./inbound-mime";

export class InboundSyncError extends Error {}
const incompleteDownload = "A message download was incomplete. Sync again to resume.";

export async function fetchInboundSource(client: Pick<ImapFlow, "fetchOne" | "usable">, uid: number, reportedSize: number) {
  if (reportedSize > MAX_MIME_BYTES) return { raw: null, bytes: reportedSize };

  async function readRange(start: number, maxLength: number) {
    // ImapFlow uses BODY.PEEK to preserve the provider's Seen flag.
    const item = await client.fetchOne(uid, { source: { start, maxLength } }, { uid: true });
    if (!client.usable) throw new InboundSyncError("The mailbox connection closed during download. Sync again to resume.");
    if (!item) return false;
    if (item.uid !== uid || !item.source) throw new InboundSyncError(incompleteDownload);
    return item.source;
  }

  const raw = await readRange(0, MAX_MIME_BYTES + 1);
  if (!raw) return false; // Expunged between header and source fetch.
  if (raw.length > MAX_MIME_BYTES) return { raw: null, bytes: raw.length };
  if (raw.length === reportedSize) return { raw, bytes: raw.length };

  // QQ can report a different RFC822.SIZE. Starting at the last received byte,
  // a two-byte range must return just that byte if we reached the end.
  if (!raw.length) throw new InboundSyncError(incompleteDownload);
  const last = raw.length - 1;
  const tail = await readRange(last, 2);
  if (!tail || tail.length !== 1 || tail[0] !== raw[last]) throw new InboundSyncError(incompleteDownload);
  return { raw, bytes: raw.length + tail.length };
}
