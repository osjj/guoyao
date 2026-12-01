"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Paperclip, Send, Trash2, X } from "lucide-react";
import type { MailStatus } from "@/lib/mailbox/types";
import { fileSize, MailboxError, mailboxRequest, messageFor } from "./client";
import { RichEditor, type RichEditorHandle, type RichEditorValue } from "./rich-editor";
import styles from "./mailbox.module.css";

export type ComposeSeed = { to: string; cc?: string; subject: string; replyToId?: string; inquiryId?: string };
export type SendResult = { id: string; threadKey: string; status: MailStatus; rejectedAddresses?: string[] };

type Draft = ComposeSeed & {
  cc: string;
  body: string;
  bodyHtml?: string;
  requestId: string;
  attachments: { id: string; name: string; size: number; type: string; inline?: true }[];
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
  const blank: Draft = { ...seed, cc: seed.cc || "", body: "", requestId: crypto.randomUUID(), attachments: [], attempted: false };
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return blank;
    const { draft, savedAt } = JSON.parse(raw);
    if (Date.now() - savedAt < LIFETIME && draft.replyToId === seed.replyToId &&
        ["to", "cc", "body", "subject", "requestId"].every((k) => typeof draft[k] === "string") &&
        (draft.bodyHtml === undefined || (typeof draft.bodyHtml === "string" && draft.bodyHtml.length <= 512 * 1024)) &&
        typeof draft.attempted === "boolean" && Array.isArray(draft.attachments) && draft.attachments.length <= 10 &&
        draft.attachments.every((file: Draft["attachments"][number]) => file && typeof file.id === "string" &&
          (file.inline === undefined || file.inline === true) &&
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
  const [initialDraft] = useState(() => restoreDraft(storageKey, seed, cache));
  const [draft, setDraft] = useState(initialDraft);
  const [showCc, setShowCc] = useState(Boolean(initialDraft.cc));
  const [files, setFiles] = useState<Record<string, File>>(() => cache.get(storageKey)?.files ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const activeRequest = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const editor = useRef<RichEditorHandle>(null);
  const toInput = useRef<HTMLInputElement>(null);
  const missing = draft.attachments.filter((attachment) => !files[attachment.id]);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    (seed.to ? editor.current : toInput.current)?.focus();
    return () => node?.close();
  }, [seed.to]);

  function save(next: Draft, nextFiles = files) {
    setDraft(next);
    setStorageAvailable(persistDraft(storageKey, next, nextFiles, cache));
  }

  function updateText(key: "to" | "cc" | "subject", value: string) {
    save({ ...draft, [key]: value });
    setError("");
  }

  function insertTemplate(title: string) {
    const text = templates.find((template) => template.title === title)?.text;
    if (text && !draft.attempted && !activeRequest.current) editor.current?.insertTemplate(text);
  }

  function withinFileLimit(parts: { size: number }[]) {
    if (parts.length <= 10 && parts.reduce((sum, file) => sum + file.size, 0) <= MAX_BYTES) return true;
    setError("Use up to 10 files and 10 MB total, including images in the message.");
    return false;
  }

  function updateBody(value: RichEditorValue, added: { id: string; file: File }[] = []) {
    if (draft.attempted || activeRequest.current) return;
    const attachments = draft.attachments.filter(part => !part.inline || value.inlineIds.includes(part.id));
    let nextFiles = files;
    if (added.length || attachments.length !== draft.attachments.length) {
      nextFiles = { ...files };
      for (const part of draft.attachments) {
        if (part.inline && !value.inlineIds.includes(part.id)) delete nextFiles[part.id];
      }
      for (const { id, file } of added) {
        if (!value.inlineIds.includes(id)) continue;
        nextFiles[id] = file;
        if (!attachments.some(part => part.id === id)) {
          attachments.push({ id, name: file.name, type: file.type, size: file.size, inline: true });
        }
      }
      if (!withinFileLimit(attachments)) return;
      setFiles(nextFiles);
    }
    save({ ...draft, body: value.text, bodyHtml: value.html, attachments }, nextFiles);
    setError("");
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
    if (!withinFileLimit(attachments)) return;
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
    if ((!draft.body.trim() && !draft.attachments.some(part => part.inline)) || !draft.subject.trim()) {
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
      if (pending.bodyHtml) form.set("bodyHtml", pending.bodyHtml);
      if (pending.replyToId) form.set("replyToId", pending.replyToId);
      for (const part of pending.attachments) form.append(part.inline ? `inline:${part.id}` : "attachments", files[part.id]);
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
          <div className={styles.field}><div className={styles.addressLabel}><label htmlFor="mail-to">To</label>
            {!showCc && <button type="button" onClick={() => setShowCc(true)} aria-expanded={false} aria-label="Add Cc recipients">Cc</button>}
          </div>
            <input ref={toInput} id="mail-to" type="email" multiple required autoComplete="off" placeholder="buyer@company.com"
              value={draft.to} readOnly={draft.attempted} onChange={(event) => updateText("to", event.target.value)} /></div>
          {showCc && <div className={styles.field}><label htmlFor="mail-cc">Cc</label>
            <input id="mail-cc" type="email" multiple autoComplete="off" value={draft.cc} readOnly={draft.attempted}
              onChange={(event) => updateText("cc", event.target.value)} /></div>}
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
            <RichEditor ref={editor} initialHtml={initialDraft.bodyHtml ?? ""} initialText={initialDraft.body}
              readOnly={busy || draft.attempted} files={files} onChange={updateBody} onError={setError}
              canInsertImages={(added, retainedInlineIds) => withinFileLimit([
                ...draft.attachments.filter(part => !part.inline || retainedInlineIds.includes(part.id)), ...added,
              ])} /></div>
          <div className={styles.fileTools}>
            <button type="button" className={styles.button} disabled={busy || (draft.attempted && !missing.length)} onClick={() => fileInput.current?.click()}>
              <Paperclip size={15} /> Attach files
            </button>
            <span>10 files · 10 MB total, including inline images</span>
            <input ref={fileInput} type="file" hidden multiple onChange={(event) => {
              addFiles(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = "";
            }} />
          </div>
          {draft.attachments.some(part => !part.inline) && <div className={styles.attachments}>{draft.attachments.filter(part => !part.inline).map((part) =>
            <span key={part.id} className={styles.chip}><span>{part.name} · {files[part.id] ? fileSize(part.size) : "Reselect file"}</span>
              <button type="button" aria-label={`Remove ${part.name}`} className={styles.icon} disabled={draft.attempted}
                onClick={() => removeAttachment(part.id)}><X size={13} /></button></span>
          )}</div>}
          {missing.length > 0 && <p className={styles.draftStatus} role="status">
            Reselect the original files to send this draft: {missing.map(part => part.name).join(", ")}.
            {!draft.attempted && missing.some(part => part.inline) && " You can also delete a missing image in the editor and paste it again."}</p>}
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
