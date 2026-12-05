"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { Bold, ImagePlus, Italic, Link2, List, ListOrdered, Redo2, Smile, Underline, Undo2, X } from "lucide-react";
import {
  editorImage, inlineImageTypes, linkUrl, plainContent, readContent, richHtmlLimit, richTextLimit,
  safeContent, signatureContent, signatureSelector, type RichEditorValue,
} from "./rich-document";
import mailboxStyles from "./mailbox.module.css";
import styles from "./rich-editor.module.css";

export type { RichEditorValue } from "./rich-document";
export type RichEditorHandle = { focus(): void; insertTemplate(text: string): void; insertSignature(): void };
export type RichEditorProps = {
  ref?: Ref<RichEditorHandle>;
  initialHtml: string;
  initialText: string;
  readOnly: boolean;
  files: Record<string, File>;
  onChange(value: RichEditorValue, added?: { id: string; file: File }[]): void;
  onError(message: string): void;
  canInsertImages(added: File[], retainedInlineIds: readonly string[]): boolean;
};

const formatting = [
  { command: "bold", label: "加粗", icon: Bold },
  { command: "italic", label: "斜体", icon: Italic },
  { command: "underline", label: "下划线", icon: Underline },
  { command: "insertUnorderedList", label: "项目符号列表", icon: List },
  { command: "insertOrderedList", label: "编号列表", icon: ListOrdered },
] as const;
const emoji = [
  ["✅", "勾选"], ["📎", "回形针"], ["📅", "日历"], ["📐", "三角尺"],
  ["📦", "包裹"], ["👍", "点赞"], ["🙂", "微笑"], ["🙏", "感谢"],
] as const;
type ImageCache = Map<string, { file: File; url: string }>;

function localPreview(cache: ImageCache, id: string, file: File) {
  const current = cache.get(id);
  if (current?.file === file) return current.url;
  if (current) URL.revokeObjectURL(current.url);
  const url = URL.createObjectURL(file);
  cache.set(id, { file, url });
  return url;
}

function showImages(editor: HTMLElement, files: Record<string, File>, cache: ImageCache) {
  for (const img of editor.querySelectorAll<HTMLImageElement>("img[data-inline-id]")) {
    const id = img.dataset.inlineId!;
    const file = files[id] ?? cache.get(id)?.file;
    if (file && inlineImageTypes.includes(file.type.toLowerCase())) {
      const url = localPreview(cache, id, file);
      if (img.getAttribute("src") !== url) img.src = url;
      img.removeAttribute("title");
    } else {
      img.removeAttribute("src");
      img.title = `请重新选择原文件（${img.alt}）`;
    }
  }
}

function selectedRange(editor: HTMLElement | null) {
  const selection = window.getSelection();
  if (!editor || !selection?.rangeCount) return null;
  const range = selection.getRangeAt(0);
  return editor.contains(range.commonAncestorContainer) ? range.cloneRange() : null;
}

function imagesOutsideSelection(editor: HTMLElement, selection: Range | null) {
  const ids = new Set<string>();
  for (const img of editor.querySelectorAll<HTMLImageElement>("img[data-inline-id]")) {
    if (selection && !selection.collapsed) {
      const bounds = document.createRange();
      bounds.selectNode(img);
      if (selection.compareBoundaryPoints(Range.START_TO_START, bounds) <= 0 &&
          selection.compareBoundaryPoints(Range.END_TO_END, bounds) >= 0) continue;
    }
    ids.add(img.dataset.inlineId!);
  }
  return [...ids];
}

function toMarkup(fragment: DocumentFragment) {
  const template = document.createElement("template");
  template.content.append(fragment);
  return template.innerHTML;
}

export function RichEditor({ ref, initialHtml, initialText, readOnly, files, onChange, onError, canInsertImages }: RichEditorProps) {
  const editor = useRef<HTMLDivElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const range = useRef<Range | null>(null);
  const applying = useRef(false);
  const last = useRef<RichEditorValue>({ html: "", text: "", inlineIds: [] });
  const [seed] = useState(() => ({ html: initialHtml, text: initialText }));
  const [cache] = useState<ImageCache>(() => new Map());
  const [active, setActive] = useState<string[]>([]);
  const [panel, setPanel] = useState<"link" | "emoji" | null>(null);
  const [link, setLink] = useState("");
  const panelId = useId();

  useLayoutEffect(() => {
    const host = editor.current!;
    const source = seed.html && seed.html.length <= richHtmlLimit ? safeContent(seed.html, "draft") : null;
    host.replaceChildren(source?.hasChildNodes() ? source : plainContent(seed.text.slice(0, richTextLimit)));
    last.current = readContent(host);
    host.dataset.empty = String(!last.current.text && !last.current.inlineIds.length);
    return () => {
      for (const entry of cache.values()) URL.revokeObjectURL(entry.url);
      cache.clear();
    };
  }, [seed, cache]);

  useLayoutEffect(() => {
    if (editor.current) showImages(editor.current, files, cache);
  }, [files, cache]);

  const remember = useCallback(() => {
    const current = selectedRange(editor.current);
    if (!current) return;
    range.current = current;
    const values = formatting.filter(({ command }) => document.queryCommandState(command)).map(({ command }) => command);
    setActive((old) => old.join() === values.join() ? old : values);
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", remember);
    return () => document.removeEventListener("selectionchange", remember);
  }, [remember]);

  useEffect(() => {
    if (panel === "link") linkInput.current?.focus();
  }, [panel]);

  function focusEditor() {
    const host = editor.current;
    if (!host) return;
    const current = selectedRange(host) || range.current;
    host.focus({ preventScroll: true });
    const selection = window.getSelection();
    if (!selection) return;
    const caret = current && host.contains(current.commonAncestorContainer) ? current : document.createRange();
    if (caret !== current) { caret.selectNodeContents(host); caret.collapse(false); }
    selection.removeAllRanges();
    selection.addRange(caret);
  }

  function publish(historyAction?: "undo" | "redo") {
    const host = editor.current;
    if (!host || readOnly || applying.current) return;
    const value = readContent(host);
    if (value.html === last.current.html && value.text === last.current.text) return;
    const retained = value.inlineIds.filter((id) => last.current.inlineIds.includes(id));
    const introduced = value.inlineIds.filter((id) => !retained.includes(id));
    const added = introduced.flatMap((id) => {
      const file = files[id] ?? cache.get(id)?.file;
      return file ? [{ id, file }] : [];
    });
    const tooLong = value.text.length > richTextLimit || value.html.length > richHtmlLimit;
    const missingImage = added.length !== introduced.length;
    if (tooLong || missingImage || (added.length && !canInsertImages(added.map((part) => part.file), retained))) {
      // Reversing a rejected history action keeps it available if the user frees attachment space later.
      let restored = false;
      if (historyAction) {
        applying.current = true;
        try { restored = document.execCommand(historyAction === "undo" ? "redo" : "undo"); }
        finally { applying.current = false; }
      }
      if (!restored || readContent(host).html !== last.current.html) {
        host.replaceChildren(last.current.html ? safeContent(last.current.html, "draft") : plainContent(last.current.text));
      }
      showImages(host, files, cache);
      range.current = null;
      focusEditor();
      if (tooLong) onError("修改后超出正文长度限制。请缩短正文或减少格式后重试。");
      if (missingImage) onError("原图片不可用。请通过「插入图片」重新添加。");
      return;
    }
    last.current = value;
    host.dataset.empty = String(!value.text && !value.inlineIds.length);
    showImages(host, files, cache);
    onChange(value, added.length ? added : undefined);
  }

  function command(name: string, value?: string) {
    if (readOnly) return;
    focusEditor();
    // Native editing commands keep typing, formatting and image insertion in the browser's undo history.
    applying.current = true;
    try {
      document.execCommand("styleWithCSS", false, "false");
      document.execCommand(name, false, value);
    } finally { applying.current = false; }
    remember();
    publish(name === "undo" || name === "redo" ? name : undefined);
  }

  useImperativeHandle(ref, () => ({
    focus: focusEditor,
    insertTemplate(text) {
      if (readOnly || !text) return;
      focusEditor();
      const selection = window.getSelection();
      selection?.collapseToEnd();
      const hasBody = Boolean(last.current.text || last.current.inlineIds.length);
      const fragment = plainContent(hasBody ? "\n\n" + text + "\n\n" : text);
      command("insertHTML", toMarkup(fragment));
    },
    insertSignature() {
      const host = editor.current;
      if (!host || readOnly || host.querySelector(signatureSelector)) return;
      focusEditor();
      const selection = window.getSelection();
      if (!selection) return;
      const previous = selectedRange(host);
      const hasBody = Boolean(last.current.text.trim() || last.current.inlineIds.length);
      const end = document.createRange();
      end.selectNodeContents(host);
      end.collapse(false);
      selection.removeAllRanges();
      selection.addRange(end);

      const content = document.createDocumentFragment();
      const bodyLine = document.createElement("p");
      // The browser can merge the first inserted block into the current line.
      // Reserve that block so the greeting stays inside the signature.
      bodyLine.append(document.createElement("br"));
      content.append(bodyLine, signatureContent());
      command("insertHTML", toMarkup(content));

      const signature = host.querySelector(signatureSelector);
      if (!signature) return;
      const restorePrevious = hasBody && previous && host.contains(previous.commonAncestorContainer)
        && !signature.contains(previous.startContainer) && !signature.contains(previous.endContainer);
      const caret = restorePrevious ? previous : document.createRange();
      if (!restorePrevious) {
        const bodyLine = !hasBody && signature.previousElementSibling;
        if (bodyLine) caret.selectNodeContents(bodyLine);
        else caret.setStartBefore(signature);
        caret.collapse(true);
      }
      selection.removeAllRanges();
      selection.addRange(caret);
      remember();
    },
  }));

  function insertImages(images: File[]) {
    if (!images.length || readOnly) return;
    if (images.some((file) => !inlineImageTypes.includes(file.type.toLowerCase()))) {
      onError("正文图片支持 PNG、JPEG、GIF 和 WebP。其他文件请通过「添加附件」上传。");
      return;
    }
    focusEditor();
    const host = editor.current!;
    if (!canInsertImages(images, imagesOutsideSelection(host, selectedRange(host)))) return;
    const content = document.createDocumentFragment();
    for (const file of images) {
      const id = crypto.randomUUID();
      const img = editorImage(id, file.name);
      img.src = localPreview(cache, id, file);
      content.append(img);
    }
    command("insertHTML", toMarkup(content));
  }

  function insertTransfer(transfer: DataTransfer) {
    if (readOnly) return;
    const incoming = Array.from(transfer.files);
    if (!incoming.length) {
      for (const item of transfer.items) {
        const file = item.kind === "file" ? item.getAsFile() : null;
        if (file) incoming.push(file);
      }
    }
    if (incoming.length) { insertImages(incoming); return; }
    const plain = transfer.getData("text/plain");
    const html = transfer.getData("text/html");
    if (plain.length > richTextLimit || html.length > richHtmlLimit) {
      onError("粘贴内容过长，请缩短后重试。");
      return;
    }
    const clean = html ? safeContent(html, "paste") : null;
    if (clean?.hasChildNodes()) command("insertHTML", toMarkup(clean));
    else if (plain) command("insertText", plain);
  }

  function toggleLink() {
    if (readOnly) return;
    remember();
    const current = range.current?.startContainer;
    const anchor = (current instanceof Element ? current : current?.parentElement)?.closest("a");
    setLink(anchor?.getAttribute("href") || "");
    setPanel(panel === "link" ? null : "link");
  }

  function applyLink() {
    const href = linkUrl(link.trim());
    if (!href) { onError("请输入 http、https 或 mailto 链接。"); linkInput.current?.focus(); return; }
    focusEditor();
    if (!window.getSelection()?.isCollapsed) {
      command("createLink", href);
    } else {
      const element = range.current?.startContainer;
      const anchor = (element instanceof Element ? element : element?.parentElement)?.closest("a");
      if (anchor && editor.current?.contains(anchor)) {
        const selection = window.getSelection();
        const selected = document.createRange();
        selected.selectNodeContents(anchor);
        selection?.removeAllRanges(); selection?.addRange(selected);
        command("createLink", href);
      } else {
        const content = document.createDocumentFragment();
        const newLink = document.createElement("a");
        newLink.href = href;
        newLink.textContent = href;
        content.append(newLink);
        command("insertHTML", toMarkup(content));
      }
    }
    setPanel(null);
  }

  return <div className={styles.shell} data-readonly={readOnly} onKeyDownCapture={(event) => {
    if (panel && event.key === "Escape") {
      event.preventDefault(); event.stopPropagation(); setPanel(null); focusEditor();
    }
  }}>
    <div className={styles.toolbar} role="group" aria-label="邮件正文格式">
      {formatting.map(({ command: action, icon: Icon, label }) => <button key={action} type="button" aria-label={label} title={label}
        aria-pressed={active.includes(action)} disabled={readOnly} onMouseDown={(event) => event.preventDefault()}
        onClick={() => { setPanel(null); command(action); }}><Icon size={16} /></button>)}
      <button type="button" aria-label="插入链接" title="插入链接（Ctrl / ⌘ + K）" aria-expanded={panel === "link" && !readOnly} aria-controls={panelId}
        disabled={readOnly} onMouseDown={(event) => event.preventDefault()} onClick={toggleLink}><Link2 size={16} /></button>
      <button type="button" aria-label="插入图片" title="插入图片" disabled={readOnly}
        onMouseDown={(event) => event.preventDefault()} onClick={() => { remember(); setPanel(null); imageInput.current?.click(); }}><ImagePlus size={17} /></button>
      <button type="button" aria-label="插入表情" title="插入表情" aria-expanded={panel === "emoji" && !readOnly} aria-controls={panelId}
        disabled={readOnly} onMouseDown={(event) => event.preventDefault()} onClick={() => { remember(); setPanel(panel === "emoji" ? null : "emoji"); }}><Smile size={16} /></button>
      <span className={styles.spacer} />
      <button type="button" aria-label="撤销" title="撤销" disabled={readOnly}
        onMouseDown={(event) => event.preventDefault()} onClick={() => command("undo")}><Undo2 size={16} /></button>
      <button type="button" aria-label="重做" title="重做" disabled={readOnly}
        onMouseDown={(event) => event.preventDefault()} onClick={() => command("redo")}><Redo2 size={16} /></button>
      <input ref={imageInput} type="file" multiple accept={inlineImageTypes.join(",")} hidden disabled={readOnly} onChange={(event) => {
        insertImages(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = "";
      }} />
    </div>
    {panel && !readOnly && <div className={styles.panel} id={panelId} role="group" aria-label={panel === "link" ? "链接设置" : "表情"}>
      {panel === "link" ? <>
        <input ref={linkInput} aria-label="链接地址" placeholder="https://example.com" type="text" inputMode="url" value={link}
          onChange={(event) => setLink(event.target.value)} onKeyDown={(event) => {
            if (event.key === "Enter") { event.preventDefault(); applyLink(); }
          }} />
        <button type="button" className={styles.apply} onClick={applyLink}>应用链接</button>
      </> : emoji.map(([symbol, name]) => <button type="button" key={name} aria-label={name} title={name} className={styles.emoji}
        onMouseDown={(event) => event.preventDefault()} onClick={() => { command("insertText", symbol); setPanel(null); }}>{symbol}</button>)}
      <button type="button" className={styles.dismiss} aria-label="关闭格式选项" onClick={() => { setPanel(null); focusEditor(); }}><X size={15} /></button>
    </div>}
    <div id="mail-body" ref={editor} role="textbox" aria-label="邮件正文" aria-multiline="true" aria-readonly={readOnly}
      aria-placeholder="输入邮件正文，可粘贴截图…"
      tabIndex={0} contentEditable={!readOnly} suppressContentEditableWarning className={`${styles.editor} ${mailboxStyles.signatureContent}`} spellCheck
      onInput={(event) => {
        const type = (event.nativeEvent as InputEvent).inputType;
        publish(type === "historyUndo" ? "undo" : type === "historyRedo" ? "redo" : undefined);
      }} onBlur={remember} onMouseUp={remember} onKeyUp={remember}
      onKeyDown={(event) => {
        if (!readOnly && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); toggleLink(); }
        if (!readOnly && (event.ctrlKey || event.metaKey) && !event.altKey && ["y", "z"].includes(event.key.toLowerCase())) {
          event.preventDefault(); command(event.key.toLowerCase() === "y" || event.shiftKey ? "redo" : "undo");
        }
      }}
      onPaste={(event) => { event.preventDefault(); insertTransfer(event.clipboardData); }}
      onDragOver={(event) => { event.preventDefault(); }}
      onDrop={(event) => {
        event.preventDefault();
        if (readOnly) return;
        const host = editor.current!;
        const caret = document.caretPositionFromPoint?.(event.clientX, event.clientY);
        const drop = caret ? document.createRange() : document.caretRangeFromPoint?.(event.clientX, event.clientY);
        if (drop && caret) { drop.setStart(caret.offsetNode, caret.offset); drop.collapse(true); }
        if (drop && host.contains(drop.commonAncestorContainer)) {
          const selection = window.getSelection();
          selection?.removeAllRanges(); selection?.addRange(drop); range.current = drop;
        }
        insertTransfer(event.dataTransfer);
      }}
      onClick={(event) => {
        const target = event.target as Element;
        if (target.closest("a")) event.preventDefault();
        if (!readOnly && target.matches("img[data-inline-id]")) {
          const selected = document.createRange();
          selected.selectNode(target);
          const selection = window.getSelection();
          selection?.removeAllRanges(); selection?.addRange(selected); range.current = selected;
        }
      }}
    />
  </div>;
}
