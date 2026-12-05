export type ComposeSeed = {
  to: string;
  cc?: string;
  subject: string;
  replyToId?: string;
  inquiryId?: string;
  threadKey?: string;
};

export type Draft = ComposeSeed & {
  cc: string;
  body: string;
  bodyHtml?: string;
  requestId: string;
  attachments: { id: string; name: string; size: number; type: string; inline?: true }[];
  attempted: boolean;
  sendState?: "SENDING" | "UNKNOWN";
};

type SavedDraft = { draft: Draft; savedAt: number };
export type DraftCache = Map<string, SavedDraft & { files: Record<string, File> }>;
export type MailboxDraftState = "draft" | "pending";
export type MailboxDraftEntry = { state: MailboxDraftState; sendState?: Draft["sendState"]; seed: ComposeSeed; storageKey: string };
export type MailboxDraftSummary = {
  newDraft: MailboxDraftEntry | null;
  threads: ReadonlyMap<string, MailboxDraftEntry>;
  replies: ReadonlyMap<string, MailboxDraftEntry>;
};

const draftLifetime = 24 * 60 * 60 * 1000;

export function activeDraft(savedAt: number) {
  return Number.isFinite(savedAt) && Date.now() - savedAt < draftLifetime;
}

export function readSavedDraft(key: string): SavedDraft | null {
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  try {
    const { draft, savedAt } = JSON.parse(raw);
    if (activeDraft(savedAt) &&
        ["to", "cc", "body", "subject", "requestId"].every((name) => typeof draft[name] === "string") &&
        (draft.bodyHtml === undefined || (typeof draft.bodyHtml === "string" && draft.bodyHtml.length <= 512 * 1024)) &&
        [draft.replyToId, draft.inquiryId, draft.threadKey].every((value) => value === undefined || typeof value === "string") &&
        (draft.sendState === undefined || draft.sendState === "SENDING" || draft.sendState === "UNKNOWN") &&
        typeof draft.attempted === "boolean" && Array.isArray(draft.attachments) && draft.attachments.length <= 10 &&
        draft.attachments.every((file: Draft["attachments"][number]) => file && typeof file.id === "string" &&
          (file.inline === undefined || file.inline === true) && typeof file.name === "string" &&
          typeof file.type === "string" && Number.isFinite(file.size))) {
      return { draft, savedAt };
    }
  } catch { /* A legacy or corrupted value can be ignored. */ }
  return null;
}

export function mailboxDraftState(draft: Draft): MailboxDraftState | null {
  if (draft.attempted) return "pending";
  const hasBody = Boolean(draft.body.trim() || draft.attachments.length);
  const hasHeaders = !draft.replyToId && Boolean(draft.to.trim() || draft.cc.trim() || draft.subject.trim());
  return hasBody || hasHeaders ? "draft" : null;
}

export function mailboxDraftSummary(prefix: string, cache: DraftCache): MailboxDraftSummary {
  const threads = new Map<string, MailboxDraftEntry>();
  const replies = new Map<string, MailboxDraftEntry>();
  let newDraft: MailboxDraftEntry | null = null;
  if (!prefix) return { newDraft, threads, replies };
  const candidates = new Map<string, SavedDraft>();
  try {
    for (let index = 0; index < sessionStorage.length; index++) {
      const key = sessionStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const saved = readSavedDraft(key);
      if (saved) candidates.set(key, saved);
    }
  } catch { /* Drafts in the current tab are still available from memory. */ }
  for (const [key, saved] of cache) {
    if (key.startsWith(prefix) && activeDraft(saved.savedAt)) candidates.set(key, saved);
  }

  for (const [storageKey, { draft }] of [...candidates].sort(([, a], [, b]) => b.savedAt - a.savedAt)) {
    const state = mailboxDraftState(draft);
    if (!state) continue;
    const { to, cc, subject, threadKey, replyToId, inquiryId } = draft;
    const entry = { state, sendState: draft.sendState, seed: { to, cc, subject, threadKey, replyToId, inquiryId }, storageKey };
    if (threadKey && preferDraft(threads.get(threadKey), state)) threads.set(threadKey, entry);
    if (replyToId && preferDraft(replies.get(replyToId), state)) replies.set(replyToId, entry);
    if (!replyToId && !inquiryId && preferDraft(newDraft, state)) newDraft = entry;
  }
  return { newDraft, threads, replies };
}

function preferDraft(current: MailboxDraftEntry | undefined | null, state: MailboxDraftState) {
  return !current || (current.state === "draft" && state === "pending");
}
