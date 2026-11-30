import { z } from "zod";
import { outgoingProviders, type MailChannel } from "./providers";

export class InvalidMailboxSender extends Error {}

export type SenderPolicy = { senderMode?: "qq-login" };

function qqAddress(login: string) {
  const result = z.email().max(254).regex(/@qq\.com$/i).safeParse(login);
  if (!result.success) throw new InvalidMailboxSender("Enter your full @qq.com email address for the QQ Mail outgoing connection.");
  return result.data.slice(0, result.data.lastIndexOf("@")) + "@qq.com";
}

export function senderPolicyForConnection(channel: MailChannel, provider: string, login: string): SenderPolicy {
  if (channel !== "smtp" || provider !== "qq") return {};
  qqAddress(login);
  return { senderMode: "qq-login" };
}

export function smtpSenderAddress(account: string, endpoint: { host: string; user: string } & SenderPolicy) {
  // Older saved credentials and server-managed settings use the existing business sender.
  if (endpoint.senderMode === undefined) return account;
  if (endpoint.senderMode !== "qq-login" || endpoint.host !== outgoingProviders.qq.host) {
    throw new InvalidMailboxSender("Reconnect the outgoing provider to verify its sender address.");
  }
  return qqAddress(endpoint.user);
}
