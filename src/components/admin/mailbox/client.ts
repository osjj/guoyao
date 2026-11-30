export class MailboxError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function mailboxRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/admin/mailbox${path}`, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
  });
  if (response.status === 401 || response.redirected) {
    throw new MailboxError("Your admin session has expired. Sign in again to continue.", 401);
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new MailboxError(typeof result?.error === "string" ? result.error : "The mailbox request could not be completed.", response.status);
  }
  return result as T;
}

export function messageFor(error: unknown) {
  return error instanceof MailboxError ? error.message : "The mailbox could not be reached. Check your connection and try again.";
}

export function mailDate(value: string, full = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (!full && now.toDateString() === date.toDateString()) {
    return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleString(undefined, {
    month: "short", day: "numeric", year: full || date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    ...(full ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function fileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return bytes > 0 ? `${Math.ceil(bytes / 1024)} KB` : "0 B";
}
