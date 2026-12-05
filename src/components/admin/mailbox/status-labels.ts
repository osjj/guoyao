import type { MailStatus } from "@/lib/mailbox/types";

export const sendSourceLabel = {
  manual: "主动发信",
  reply: "会话回复",
  synced: "同步发件",
} as const;

const deliveryLabels: Record<Exclude<MailStatus, "RECEIVED">, string> = {
  SENT: "已发",
  SENDING: "发送中",
  UNKNOWN: "发送结果待确认",
  FAILED: "发送失败",
};

export function deliveryLabel(status: Exclude<MailStatus, "RECEIVED">, partialAcceptance = false) {
  return status === "SENT" && partialAcceptance ? "部分收件人被拒绝" : deliveryLabels[status];
}
