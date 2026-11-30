import type { InboundMessage } from "./inbound-mime";

export type InboundRead = { message: InboundMessage | null; bytes: number };

/** A successful commit covers this UID and any preceding, out-of-scope UIDs. */
export async function scanInboundUids(
  ids: number[], from: number, upper: number, shouldPause: () => boolean,
  read: (uid: number) => Promise<InboundRead>,
  commit: (previous: number, next: number, message: InboundMessage | null) => Promise<boolean>,
) {
  const sorted = [...new Set(ids)].filter((uid) => Number.isSafeInteger(uid) && uid > from && uid <= upper).sort((a, b) => a - b);
  let cursor = from;
  let processed = from;
  let count = 0;
  let bytes = 0;
  let relevant = 0;
  let imported = 0;
  for (const uid of sorted) {
    if (shouldPause() || count >= 100 || relevant >= 25 || bytes >= 50 * 1024 * 1024) break;
    const result = await read(uid);
    processed = uid;
    bytes += result.bytes;
    count++;
    if (result.message) relevant++;
    if (result.message || count % 25 === 0) {
      if (await commit(cursor, uid, result.message)) imported++;
      cursor = uid;
    }
  }
  // SEARCH uses a fixed UIDNEXT snapshot. A failed read/commit throws before this checkpoint.
  const complete = count === sorted.length;
  const checkpoint = complete ? upper : processed;
  if (checkpoint > cursor) await commit(cursor, checkpoint, null);
  return { imported, hasMore: !complete };
}
