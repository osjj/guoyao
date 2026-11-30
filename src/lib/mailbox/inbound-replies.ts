import type { MailMessage } from "@/generated/prisma/client";

export type ReplyAncestor = Pick<MailMessage,
  "messageId" | "direction" | "status" | "requestId" | "toAddresses" | "ccAddresses" | "rejectedAddresses" | "inReplyTo" | "references"
>;

export async function isReplyToAdminMail(
  sender: string,
  references: string[],
  inReplyTo: string | null,
  findInAccount: (ids: string[]) => Promise<ReplyAncestor[]>,
) {
  const address = sender.toLowerCase();
  if (!address) return false;
  const visited = new Set<string>();
  // Prefer immediate parents; some clients omit the older References entirely.
  let pending = [...(inReplyTo ? [inReplyTo] : []), ...references.toReversed()];
  for (let depth = 0; depth < 12 && visited.size < 160; depth++) {
    const ids = [...new Set(pending)].filter((id) => !visited.has(id)).slice(0, 160 - visited.size);
    if (!ids.length) break;
    ids.forEach((id) => visited.add(id));
    const ancestors = await findInAccount(ids);
    pending = [];
    for (const row of ancestors) {
      if (row.direction === "INBOUND") {
        if (row.inReplyTo) pending.push(row.inReplyTo);
        pending.push(...row.references.toReversed());
        continue;
      }
      if (!row.requestId || !["SENT", "SENDING", "UNKNOWN"].includes(row.status)) continue;
      const recipientMatches = (recipient: string) => recipient.toLowerCase() === address;
      if (!row.rejectedAddresses.some(recipientMatches) && [...row.toAddresses, ...row.ccAddresses].some(recipientMatches)) return true;
    }
  }
  return false;
}
