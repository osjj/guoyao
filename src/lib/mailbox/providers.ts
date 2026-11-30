// Only the server environment may supply a custom network destination.
export const incomingProviders = {
  qq: { label: "QQ Mail", host: "imap.qq.com", port: 993, secure: true },
  exmail: { label: "Tencent Business Mail", host: "imap.exmail.qq.com", port: 993, secure: true },
  gmail: { label: "Gmail / Google Workspace", host: "imap.gmail.com", port: 993, secure: true },
  netease: { label: "NetEase 163", host: "imap.163.com", port: 993, secure: true },
} as const;

export const outgoingProviders = {
  qq: { label: "QQ Mail", host: "smtp.qq.com", port: 465, secure: true },
  exmail: { label: "Tencent Business Mail", host: "smtp.exmail.qq.com", port: 465, secure: true },
  gmail: { label: "Gmail / Google Workspace", host: "smtp.gmail.com", port: 465, secure: true },
  netease: { label: "NetEase 163", host: "smtp.163.com", port: 465, secure: true },
  smtp2go: { label: "SMTP2GO", host: "mail.smtp2go.com", port: 587, secure: false },
} as const;

export type MailChannel = "imap" | "smtp";
