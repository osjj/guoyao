export type MailStatus = "RECEIVED" | "SENDING" | "SENT" | "FAILED" | "UNKNOWN";
export type MailDirection = "INBOUND" | "OUTBOUND";
export type MailSendSource = "manual" | "reply" | "synced";

export type MailboxRow = {
  id: string;
  threadKey: string;
  subject: string;
  contact: string;
  preview: string;
  occurredAt: string;
  unread: boolean;
  count: number;
  hasAttachments: boolean;
  status: MailStatus;
  hasInbound: boolean;
  activityDirection: MailDirection | null;
  siteInquiry: boolean;
  sendSource: MailSendSource | null;
  deliveryStatus: Exclude<MailStatus, "RECEIVED"> | null;
  partialAcceptance: boolean;
};

export type MailboxList = {
  items: MailboxRow[];
  page: number;
  pages: number;
  total: number;
  unread: number;
  account: string;
  senderAddress: string | null;
  canSend: boolean;
  canSync: boolean;
  lastSync: string | null;
};

export type MailboxItem = {
  id: string;
  subject: string;
  body: string;
  previewHtml: string | null;
  fromAddress: string;
  fromName: string;
  occurredAt: string;
  toAddresses: string[];
  ccAddresses: string[];
  rejectedAddresses: string[];
  replyTo: string | null;
  direction: MailDirection;
  status: MailStatus;
  siteInquiry: boolean;
  sendSource?: MailSendSource | null;
  attachments: { id: string; filename: string; mimeType: string; size: number }[];
};
