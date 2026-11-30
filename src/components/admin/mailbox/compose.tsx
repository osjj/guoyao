"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Paperclip, Send, Trash2, X } from "lucide-react";
import type { MailStatus } from "@/lib/mailbox/types";
import { fileSize, MailboxError, mailboxRequest, messageFor } from "./client";
import styles from "./mailbox.module.css";

export type ComposeSeed = { to: string; cc?: string; subject: string; replyToId?: string; inquiryId?: string };
export type SendResult = { id: string; threadKey: string; status: MailStatus; rejectedAddresses?: string[] };

type Draft = ComposeSeed & {
  cc: string;
  body: string;
  requestId: string;
  attachments: { id: string; name: string; size: number; type: string }[];
  attempted: boolean;
};
export type DraftCache = Map<string, { draft: Draft; files: Record<string, File>; savedAt: number }>;

const MAX_BYTES = 10 * 1024 * 1024;
const LIFETIME = 24 * 60 * 60 * 1000;
const templates = [
  { title: "Drawings and finish", text: "Could you share the latest drawings for the metalwork, including dimensions and material grades? A finish code, sample photo or reference panel would help us match the required appearance." },
  { title: "Quantities and destination", text: "Could you confirm the quantity for each item and the delivery city, country and postal code? Please also let us know if the order will need to ship in separate batches." },
  { title: "Quotation follow-up", text: "Have you had a chance to review our quotation? Please let us know if the quantities, finish or delivery requirements have changed, or if you have any questions about the quoted items." },
] as const;

function restoreDraft(key: string, seed: ComposeSeed, cache: DraftCache): Draft {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.savedAt < LIFETIME) return cached.draft;
  cache.delete(key);
  const blank = { ...seed, cc: seed.cc || "", body: "", requestId: crypto.randomUUID(), attachments: [], attempted: false };
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return blank;
    const { draft, savedAt } = JSON.parse(raw);
    if (Date.now() - savedAt < LIFETIME && draft.replyToId === seed.replyToId &&
        ["to", "cc", "body", "subject", "requestId"].every((k) => typeof draft[k] === "string") &&
        typeof draft.attempted === "boolean" && Array.isArray(draft.attachments) && draft.attachments.length <= 10 &&
        draft.attachments.every((file: Draft["attachments"][number]) => file && typeof file.id === "string" &&
          typeof file.name === "string" && typeof file.type === "string" && Number.isFinite(file.size))) {
      return draft;
    }
    sessionStorage.removeItem(key);
  } catch { /* Storage may be disabled. The current editor stays usable. */ }
  return blank;
}

function persistDraft(key: string, draft: Draft, files: Record<string, File>, cache: DraftCache) {
  const savedAt = Date.now();
  cache.set(key, { draft, files, savedAt });
  try {
    sessionStorage.setItem(key, JSON.stringify({ draft, savedAt }));
    return true;
  } catch { return false; }
}

export function ComposeDialog({
  seed, storageKey, canSend, senderAddress, cache, onClose, onResult,
}: {
  seed: ComposeSeed;
  storageKey: string;
  canSend: boolean;
  senderAddress: string | null;
  cache: DraftCache;
  onClose: () => void;
  onResult: (result: SendResult) => void;
}) {
  // The workspace mounts this dialog after hydration, when tab storage is available.
  const [draft, setDraft] = useState(() => restoreDraft(storageKey, seed, cache));
  const [files, setFiles] = useState<Record<string, File>>(() => cache.get(storageKey)?.files ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const activeRequest = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const bodyInput = useRef<HTMLTextAreaElement>(null);
  const bodyWasFocused = useRef(false);
  const toInput = useRef<HTMLInputElement>(null);
  const missing = draft.attachments.filter((attachment) => !files[attachment.id]);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    (seed.to ? bodyInput.current : toInput.current)?.focus();
    return () => node?.close();
  }, [seed.to]);

  function save(next: Draft, nextFiles = files) {
    setDraft(next);
    setStorageAvailable(persistDraft(storageKey, next, nextFiles, cache));
  }

  function updateText(key: "to" | "cc" | "subject" | "body", value: string) {
    save({ ...draft, [key]: value });
    setError("");
  }

  function insertTemplate(title: string) {
    const text = templates.find((template) => template.title === title)?.text;
    const field = bodyInput.current;
    if (!text || !field || draft.attempted || activeRequest.current) return;
    // Use the end of an active selection so inserting a template never erases selected text.
    const at = bodyWasFocused.current ? field.selectionEnd : draft.body.length;
    const before = draft.body.slice(0, at);
    const after = draft.body.slice(at);
    const paragraph = before && !before.endsWith("\n") ? "\n\n" + text : text;
    const value = before + paragraph + (after && !after.startsWith("\n") ? "\n\n" : "") + after;
    if (value.length > field.maxLength) {
      setError("The template would exceed the message length limit. Shorten your draft and try again.");
      return;
    }
    updateText("body", value);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(at + paragraph.length, at + paragraph.length);
    });
  }

  function addFiles(added: File[]) {
    if (!added.length) return;
    const attachments = [...draft.attachments];
    const nextFiles = { ...files };
    for (const file of added) {
      const original = attachments.find((part) => !nextFiles[part.id] && part.name === file.name &&
        part.size === file.size && part.type === file.type);
      if (original) {
        nextFiles[original.id] = file;
      } else if (draft.attempted) {
        setError("Reselect the original attachments for this send attempt.");
        return;
      } else {
        const id = crypto.randomUUID();
        attachments.push({ id, name: file.name, size: file.size, type: file.type });
        nextFiles[id] = file;
      }
    }
    if (attachments.length > 10 || attachments.reduce((sum, file) => sum + file.size, 0) > MAX_BYTES) {
      setError("Choose up to 10 attachments with a combined size of 10 MB.");
      return;
    }
    setFiles(nextFiles);
    save({ ...draft, attachments }, nextFiles);
    setError("");
  }

  function removeAttachment(id: string) {
    const nextFiles = { ...files };
    delete nextFiles[id];
    setFiles(nextFiles);
    save({ ...draft, attachments: draft.attachments.filter((part) => part.id !== id) }, nextFiles);
  }

  function forget() {
    try { sessionStorage.removeItem(storageKey); } catch { /* Current editor is still cleared. */ }
    cache.delete(storageKey);
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeRequest.current || !canSend || !senderAddress || missing.length) return;
    if (!draft.body.trim() || !draft.subject.trim()) {
      setError("Add a subject and a message before sending.");
      return;
    }
    const recipients = [draft.to, draft.cc].flatMap((value) => value.split(",")).filter((value) => value.trim());
    if (recipients.length > 50) {
      setError("Use up to 50 recipients across To and Cc.");
      return;
    }
    const pending = { ...draft, attempted: true };
    activeRequest.current = true;
    setBusy(true);
    setError("");
    save(pending);
    try {
      const form = new FormData();
      form.set("expectedSender", senderAddress);
      for (const field of ["to", "cc", "subject", "body", "requestId"] as const) form.set(field, pending[field]);
      if (pending.replyToId) form.set("replyToId", pending.replyToId);
      for (const part of pending.attachments) form.append("attachments", files[part.id]);
      const result = await mailboxRequest<SendResult>("/send", { method: "POST", body: form });
      if (result.status === "FAILED") {
        // SMTP definitively rejected this attempt. Only a deliberate subsequent send gets a fresh key.
        save({ ...draft, attempted: false, requestId: crypto.randomUUID() });
        setError("The mail server rejected this message. Review the recipients and settings before trying again.");
        return;
      }
      forget();
      onResult(result);
    } catch (cause) {
      if (cause instanceof MailboxError && cause.status >= 400 && cause.status < 500 && cause.status !== 409) {
        save({ ...draft, attempted: false });
      }
      setError(messageFor(cause));
    } finally {
      activeRequest.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="mail-compose-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <form onSubmit={send}>
        <div className={styles.dialogHeader}>
          <h2 id="mail-compose-title">{seed.replyToId ? "Reply to conversation" : "New message"}</h2>
          <button type="button" className={styles.icon} aria-label="Close compose" disabled={busy} onClick={onClose}><X size={19} /></button>
        </div>
        <div className={styles.dialogBody}>
          {senderAddress && <p className={styles.recipients} style={{ marginBottom: ".85rem" }}>From <strong>{senderAddress}</strong></p>}
          <div className={styles.field}><label htmlFor="mail-to">To</label>
            <input ref={toInput} id="mail-to" type="email" multiple required autoComplete="off" placeholder="buyer@company.com"
              value={draft.to} readOnly={draft.attempted} onChange={(event) => updateText("to", event.target.value)} /></div>
          <div className={styles.field}><label htmlFor="mail-cc">Cc</label>
            <input id="mail-cc" type="email" multiple autoComplete="off" value={draft.cc} readOnly={draft.attempted}
              onChange={(event) => updateText("cc", event.target.value)} /></div>
          <div className={styles.field}><label htmlFor="mail-subject">Subject</label>
            <input id="mail-subject" maxLength={300} required value={draft.subject} readOnly={draft.attempted}
              onChange={(event) => updateText("subject", event.target.value)} /></div>
          <div className={styles.field}>
            <div className={styles.bodyTools}><label htmlFor="mail-body">Message</label>
              <select value="" aria-label="Insert template" disabled={busy || draft.attempted}
                onChange={(event) => insertTemplate(event.target.value)}>
                <option value="" disabled>Insert template…</option>
                {templates.map(({ title }) => <option key={title} value={title}>{title}</option>)}
              </select>
            </div>
            <textarea ref={bodyInput} id="mail-body" maxLength={100000} rows={6} required value={draft.body} readOnly={draft.attempted}
              onFocus={() => { bodyWasFocused.current = true; }}
              onChange={(event) => updateText("body", event.target.value)} /></div>
          <div className={styles.fileTools}>
            <button type="button" className={styles.button} disabled={busy || (draft.attempted && !missing.length)} onClick={() => fileInput.current?.click()}>
              <Paperclip size={15} /> Attach files
            </button>
            <span>10 files · 10 MB total</span>
            <input ref={fileInput} type="file" hidden multiple onChange={(event) => {
              addFiles(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = "";
            }} />
          </div>
          {draft.attachments.length > 0 && <div className={styles.attachments}>{draft.attachments.map((part) =>
            <span key={part.id} className={styles.chip}><span>{part.name} · {files[part.id] ? fileSize(part.size) : "Reselect file"}</span>
              <button type="button" aria-label={`Remove ${part.name}`} className={styles.icon} disabled={draft.attempted}
                onClick={() => removeAttachment(part.id)}><X size={13} /></button></span>
          )}</div>}
          {missing.length > 0 && <p className={styles.draftStatus}>Reselect the files from this draft or remove them before sending.</p>}
          <p className={styles.draftStatus}>{storageAvailable ? "Edited drafts can be reopened in this tab for 24 hours." : "Tab storage is unavailable. Your draft is kept until you leave or reload this page."}</p>
          {!canSend && <p className={styles.alert}>Open Connections and set up outgoing mail to send this draft.</p>}
          {draft.attempted && !busy && <p className={styles.alert}>The last send result is unconfirmed. Check Sent or retry the same request with its original send ID.</p>}
          {error && <p className={styles.alert} role="alert">{error}</p>}
        </div>
        <div className={styles.dialogFooter}>
          <button type="button" className={styles.quiet} disabled={busy} onClick={() => {
            forget(); onClose();
          }}><Trash2 size={15} /> Discard draft</button>
          <button className={styles.primary} type="submit" disabled={busy || !canSend || missing.length > 0}>
            {busy ? <LoaderCircle size={16} className={styles.spin} /> : <Send size={16} />}
            {busy ? "Sending…" : draft.attempted ? "Retry same request" : "Send message"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
