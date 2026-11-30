import type { MailboxItem } from "@/lib/mailbox/types";

export function replyRecipients(item: Pick<MailboxItem, "direction" | "fromAddress" | "replyTo" | "toAddresses" | "ccAddresses">, ownAddresses: readonly string[]) {
  const excluded = new Set(ownAddresses.map((address) => address.toLowerCase()));
  const take = (address: string) => {
    const key = address.trim().toLowerCase();
    if (!key || excluded.has(key)) return false;
    excluded.add(key);
    return true;
  };
  const primary = item.direction === "INBOUND" ? [item.replyTo || item.fromAddress] : item.toAddresses;
  const to = primary.filter(take);
  excluded.add(item.fromAddress.toLowerCase());
  const cc = [...item.toAddresses, ...item.ccAddresses].filter(take);
  // Self-copied sent messages can have an external participant in Cc only.
  if (!to.length && cc.length) to.push(cc.shift()!);
  return { to: to.join(", "), cc: cc.join(", ") };
}
