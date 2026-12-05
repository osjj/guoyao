"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDown, FileText, LoaderCircle, Paperclip, Reply, Send, Signature, SquarePen, Trash2, X } from "lucide-react";
import { mailSignatureMarker } from "@/lib/mailbox/signature";
import type { MailStatus } from "@/lib/mailbox/types";
import { fileSize, MailboxError, mailboxRequest, messageFor } from "./client";
import { activeDraft, mailboxDraftState, readSavedDraft, type ComposeSeed, type Draft, type DraftCache } from "./draft-summary";
import { RichEditor, type RichEditorHandle, type RichEditorValue } from "./rich-editor";
import styles from "./mailbox.module.css";

export { mailboxDraftSummary } from "./draft-summary";
export type { ComposeSeed, DraftCache, MailboxDraftEntry, MailboxDraftState, MailboxDraftSummary } from "./draft-summary";
export type SendResult = { id: string; threadKey: string; status: MailStatus; rejectedAddresses?: string[] };
type LookupResult = SendResult | { status: "NOT_FOUND" };

const MAX_BYTES = 10 * 1024 * 1024;
const templates = [
  { title: "图纸和表面处理", text: "Could you share the latest drawings for the metalwork, including dimensions and material grades? A finish code, sample photo or reference panel would help us match the required appearance." },
  { title: "数量与收货地", text: "Could you confirm the quantity for each item and the delivery city, country and postal code? Please also let us know if the order will need to ship in separate batches." },
  { title: "报价跟进", text: "Have you had a chance to review our quotation? Please let us know if the quantities, finish or delivery requirements have changed, or if you have any questions about the quoted items." },
] as const;

function restoreDraft(key: string, seed: ComposeSeed, cache: DraftCache): Draft {
  const cached = cache.get(key);
  if (cached && activeDraft(cached.savedAt)) {
    return { ...cached.draft, threadKey: seed.threadKey || cached.draft.threadKey };
  }
  cache.delete(key);
  const blank: Draft = { ...seed, cc: seed.cc || "", body: "", requestId: crypto.randomUUID(), attachments: [], attempted: false };
  try {
    const saved = readSavedDraft(key);
    if (saved && saved.draft.replyToId === seed.replyToId) {
      return { ...saved.draft, threadKey: seed.threadKey || saved.draft.threadKey };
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
  seed, storageKey, canSend, senderAddress, cache, onClose, onResult, onAttemptChange, onDraftChange,
}: {
  seed: ComposeSeed;
  storageKey: string;
  canSend: boolean;
  senderAddress: string | null;
  cache: DraftCache;
  onClose: () => void;
  onResult: (result: SendResult) => void;
  onAttemptChange?: (result: SendResult) => void;
  onDraftChange?: () => void;
}) {
  // The workspace mounts this dialog after hydration, when tab storage is available.
  const [initialDraft] = useState(() => restoreDraft(storageKey, seed, cache));
  const [draft, setDraft] = useState(initialDraft);
  const [showCc, setShowCc] = useState(Boolean(initialDraft.cc));
  const [files, setFiles] = useState<Record<string, File>>(() => cache.get(storageKey)?.files ?? {});
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [retryAllowed, setRetryAllowed] = useState(false);
  const [error, setError] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const activeRequest = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const editor = useRef<RichEditorHandle>(null);
  const toInput = useRef<HTMLInputElement>(null);
  const missing = draft.attachments.filter((attachment) => !files[attachment.id]);
  const hasSignature = draft.bodyHtml?.includes(`data-mail-signature="${mailSignatureMarker}"`);
  const pendingNotice = retryAllowed ? "未找到本次发送记录。可以使用同一发送编号重试原请求。"
    : draft.sendState === "SENDING" ? "邮件仍在处理中。请稍后查询发送状态。"
    : "发送结果尚未确认。为避免重复发送，草稿已锁定。请查询发送状态。";

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    (seed.to ? editor.current : toInput.current)?.focus();
    return () => node?.close();
  }, [seed.to]);

  function save(next: Draft, nextFiles = files) {
    const previous = cache.get(storageKey)?.draft;
    setDraft(next);
    setStorageAvailable(persistDraft(storageKey, next, nextFiles, cache));
    if (mailboxDraftState(next) !== (previous ? mailboxDraftState(previous) : null) ||
        next.threadKey !== previous?.threadKey || next.sendState !== previous?.sendState) {
      onDraftChange?.();
    }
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
    setError("附件和正文图片合计最多 10 个文件，总大小不超过 10 MB。");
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
        setError("请重新选择本次发送使用的原附件。");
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
    onDraftChange?.();
  }

  function close() {
    if (activeRequest.current) return;
    onDraftChange?.();
    onClose();
  }

  function finishAttempt(result: SendResult, original: Draft) {
    if (result.status === "FAILED") {
      // A definitive failure permits a fresh key on the next explicit send.
      save({ ...original, attempted: false, sendState: undefined, requestId: crypto.randomUUID() });
      setError("邮件服务器拒绝了这封邮件。请核对收件人和发信设置后重试。");
    } else if (result.status === "SENT") {
      forget();
      onResult(result);
      return;
    } else {
      save({ ...original, threadKey: result.threadKey, attempted: true, sendState: result.status === "SENDING" ? "SENDING" : "UNKNOWN" });
    }
    onAttemptChange?.(result);
  }

  async function checkStatus() {
    if (activeRequest.current || !draft.attempted) return;
    activeRequest.current = true;
    setChecking(true);
    setRetryAllowed(false);
    setError("");
    try {
      const params = new URLSearchParams({ requestId: draft.requestId });
      const result = await mailboxRequest<LookupResult>(`/send?${params}`);
      if (result.status === "NOT_FOUND") setRetryAllowed(true);
      else finishAttempt(result, draft);
    } catch (cause) {
      setError(messageFor(cause));
    } finally {
      activeRequest.current = false;
      setChecking(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeRequest.current || (draft.attempted && !retryAllowed) || !canSend || !senderAddress || missing.length) return;
    if ((!draft.body.trim() && !draft.attachments.some(part => part.inline)) || !draft.subject.trim()) {
      setError("请填写邮件主题和正文后再发送。");
      return;
    }
    const recipients = [draft.to, draft.cc].flatMap((value) => value.split(",")).filter((value) => value.trim());
    if (recipients.length > 50) {
      setError("收件人和抄送人合计最多 50 个。");
      return;
    }
    const pending: Draft = { ...draft, attempted: true, sendState: "SENDING" };
    activeRequest.current = true;
    setBusy(true);
    setRetryAllowed(false);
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
      finishAttempt(result, pending);
    } catch (cause) {
      if (cause instanceof MailboxError && cause.status >= 400 && cause.status < 500 && cause.status !== 409) {
        save({ ...draft, attempted: false, sendState: undefined });
      } else {
        save({ ...pending, sendState: "UNKNOWN" });
      }
      setError(messageFor(cause));
    } finally {
      activeRequest.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="mail-compose-title"
      onCancel={(event) => { event.preventDefault(); close(); }}>
      <form onSubmit={send}>
        <header className="flex shrink-0 items-center justify-between gap-2 bg-[#122c49] px-3.5 py-3 text-white sm:px-5">
          <h2 id="mail-compose-title" className="flex items-center gap-2 text-base font-semibold">
            {seed.replyToId ? <Reply size={17} className="text-blue-200" aria-hidden="true" /> : <SquarePen size={17} className="text-blue-200" aria-hidden="true" />}
            {seed.replyToId ? "回复邮件" : "写邮件"}
          </h2>
          <button type="button" className="grid size-9 shrink-0 place-items-center rounded-md text-blue-100 hover:bg-white/10 hover:text-white"
            aria-label="关闭写信" title="关闭写信" disabled={busy || checking} onClick={close}><X size={19} aria-hidden="true" /></button>
        </header>
        <div className={styles.dialogBody}>
          {senderAddress && <p className="mb-3 flex flex-wrap items-baseline gap-x-2 text-xs text-slate-600">
            发件人 <strong className="min-w-0 font-medium text-[#122c49] [overflow-wrap:anywhere]">{senderAddress}</strong>
          </p>}
          <div className={styles.field}><div className={styles.addressLabel}><label htmlFor="mail-to">收件人</label>
            {!showCc && <button type="button" onClick={() => setShowCc(true)} aria-expanded={false} aria-label="添加抄送">抄送</button>}
          </div>
            <input ref={toInput} id="mail-to" type="email" multiple required autoComplete="off" placeholder="buyer@company.com"
              value={draft.to} readOnly={draft.attempted} onChange={(event) => updateText("to", event.target.value)} /></div>
          {showCc && <div className={styles.field}><label htmlFor="mail-cc">抄送</label>
            <input id="mail-cc" type="email" multiple autoComplete="off" value={draft.cc} readOnly={draft.attempted}
              onChange={(event) => updateText("cc", event.target.value)} /></div>}
          <div className={styles.field}><label htmlFor="mail-subject">主题</label>
            <input id="mail-subject" maxLength={300} required value={draft.subject} readOnly={draft.attempted}
              onChange={(event) => updateText("subject", event.target.value)} /></div>
          <details className="group my-3 rounded-lg border border-blue-100 bg-blue-50/60">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[#122c49] [&::-webkit-details-marker]:hidden">
              <FileText size={16} className="text-[#245cca]" aria-hidden="true" />
              邮件模板
              <ChevronDown size={16} className="ml-auto text-slate-500 motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="flex flex-wrap gap-2 border-t border-blue-100 p-3">
              {templates.map(({ title }) => <button key={title} type="button" className={styles.button}
                disabled={busy || draft.attempted} onClick={() => insertTemplate(title)}>{title}</button>)}
            </div>
          </details>
          <div className={styles.field}>
            <div className={styles.editorHeading}>
              <label htmlFor="mail-body">邮件正文</label>
              <button type="button" className={styles.signatureButton} disabled={busy || draft.attempted || hasSignature}
                onClick={() => editor.current?.insertSignature()}>
                <Signature size={16} aria-hidden="true" /> {hasSignature ? "已插入签名" : "插入签名"}
              </button>
            </div>
            <RichEditor ref={editor} initialHtml={initialDraft.bodyHtml ?? ""} initialText={initialDraft.body}
              readOnly={busy || draft.attempted} files={files} onChange={updateBody} onError={setError}
              canInsertImages={(added, retainedInlineIds) => withinFileLimit([
                ...draft.attachments.filter(part => !part.inline || retainedInlineIds.includes(part.id)), ...added,
              ])} /></div>
          <div className={styles.fileTools}>
            <button type="button" className={styles.button} disabled={busy || checking || (draft.attempted && !missing.length)} onClick={() => fileInput.current?.click()}>
              <Paperclip size={15} aria-hidden="true" /> 添加附件
            </button>
            <span>含正文图片，最多 10 个文件，合计 10 MB。</span>
            <input ref={fileInput} type="file" hidden multiple onChange={(event) => {
              addFiles(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = "";
            }} />
          </div>
          {draft.attachments.some(part => !part.inline) && <ul aria-label="草稿附件"
            className="mt-2.5 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/75 p-2">
            {draft.attachments.filter(part => !part.inline).map((part) => <li key={part.id}
              className="flex min-w-0 items-center gap-2.5 rounded-md bg-white px-2.5 py-1.5">
              <FileText size={16} className="shrink-0 text-[#245cca]" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-[#122c49]" title={part.name}>{part.name}</span>
                <span className="block text-xs text-slate-600">{files[part.id] ? fileSize(part.size) : "请重新选择文件"}</span>
              </span>
              <button type="button" aria-label={`移除附件 ${part.name}`} className="grid size-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-blue-50 hover:text-[#245cca]"
                disabled={draft.attempted} onClick={() => removeAttachment(part.id)}><X size={15} aria-hidden="true" /></button>
            </li>)}
          </ul>}
          {missing.length > 0 && <p className={styles.draftStatus} role="status">
            发送前请重新选择原文件（{missing.map(part => part.name).join("、")}）。
            {!draft.attempted && missing.some(part => part.inline) && "正文中缺失的图片也可以删除后重新粘贴。"}</p>}
          {!canSend && <p className={styles.alert}>请在「邮箱连接」配置发信后发送。</p>}
          {draft.attempted && !busy && <p className={styles.alert} role="status">{pendingNotice}</p>}
          {error && <p className={styles.alert} role="alert">{error}</p>}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-t border-blue-100 bg-slate-50/75 px-3.5 py-3 sm:px-5">
          {(!draft.attempted || busy || retryAllowed) && <button className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#245cca] px-3.5 py-2 text-sm font-semibold text-white hover:enabled:bg-[#1d4eae]"
            type="submit" disabled={busy || checking || !canSend || missing.length > 0}>
            {busy ? <LoaderCircle size={16} className={styles.spin} aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
            {busy ? "正在发送…" : draft.attempted ? "重试原请求" : seed.replyToId ? "发送回复" : "发送邮件"}
          </button>}
          {draft.attempted && !busy && <button type="button" className={styles.button} disabled={checking} onClick={() => void checkStatus()}>
            {checking && <LoaderCircle size={16} className={styles.spin} aria-hidden="true" />} {checking ? "查询中…" : "查询发送状态"}
          </button>}
          <p className="order-last w-full text-xs leading-5 text-slate-600 sm:order-none sm:w-auto sm:flex-1">
            {storageAvailable ? "草稿在当前标签页保留 24 小时，可关闭后继续编辑。" : "浏览器暂无法保存草稿。请保持此页面打开，避免刷新。"}
          </p>
          {!draft.attempted && <button type="button" className={`${styles.quiet} ml-auto`} disabled={busy || checking} onClick={() => {
            forget(); onClose();
          }}><Trash2 size={15} aria-hidden="true" /> 丢弃草稿</button>}
        </footer>
      </form>
    </dialog>
  );
}
