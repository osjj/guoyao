"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownLeft, ArrowUpRight, CheckCheck, ChevronLeft, ChevronRight, Clock3, Globe2, Inbox, LoaderCircle, Mail, MailOpen,
  Paperclip, RefreshCw, Search, Send, SquarePen, X,
} from "lucide-react";
import type { MailboxList, MailboxRow } from "@/lib/mailbox/types";
import { mailDate, mailboxRequest, mailboxMessage, messageFor } from "./client";
import { ComposeDialog, mailboxDraftSummary, type ComposeSeed, type DraftCache, type MailboxDraftEntry, type MailboxDraftSummary, type SendResult } from "./compose";
import { Conversation } from "./conversation";
import { deliveryLabel, sendSourceLabel } from "./status-labels";
import styles from "./mailbox.module.css";

const folders = [
  { id: "inbox", label: "邮件会话", icon: Inbox },
  { id: "unread", label: "未读", icon: Mail },
  { id: "sent", label: "发送记录", icon: Send },
] as const;

type Folder = typeof folders[number]["id"];
type Selection = { threadKey: string; unread: boolean; knownIncoming?: boolean; focusRevision?: number; targetId?: string };
type ComposeState = ComposeSeed & { resumeKey?: string };
type Notice = { text: string; error?: boolean };
type ListState = { query: string; version: number; data?: MailboxList; error?: string };
type SyncResult = { imported: number; hasMore: boolean; warning?: string };
const autoSyncPeriod = 120_000;

function contactInitials(contact: string) {
  const firstContact = contact.split(",")[0].split("@")[0];
  return (firstContact.match(/[\p{L}\p{N}]+/gu) ?? [])
    .slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
}

function draftPrefix(adminId: string, account: string) {
  return ["guoyao-mail-draft-v1", adminId, account].map(encodeURIComponent).join(":") + ":";
}

export function MailboxWorkspace({
  adminId, initialCompose, settings,
}: { adminId: string; initialCompose?: ComposeSeed; settings: ReactNode }) {
  const [filters, setFilters] = useState<{ folder: Folder; page: number; q: string }>({ folder: "inbox", page: 1, q: "" });
  const [search, setSearch] = useState("");
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<ListState | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [readerVersion, setReaderVersion] = useState(0);
  const [compose, setCompose] = useState<ComposeState | null>(initialCompose ?? null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [moreSync, setMoreSync] = useState(false);
  const [autoError, setAutoError] = useState("");
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [marking, setMarking] = useState<Set<string>>(() => new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const [readAllError, setReadAllError] = useState("");
  const [draftCache] = useState<DraftCache>(() => new Map());
  const [drafts, setDrafts] = useState<{ account: string; summary: MailboxDraftSummary } | null>(null);
  const [retainedUnread, setRetainedUnread] = useState<MailboxRow | null>(null);
  const syncGuard = useRef(false);
  const readAllGuard = useRef(false);
  const lastAttempt = useRef(0);
  const readRequests = useRef(new Set<string>());
  const readOnOpen = useRef<string | null>(null);
  const readAllDialog = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const selectedButton = useRef<HTMLButtonElement | null>(null);
  const query = new URLSearchParams({ ...filters, page: String(filters.page) }).toString();

  useEffect(() => {
    const abort = new AbortController();
    mailboxRequest<MailboxList>(`?${query}`, { signal: abort.signal })
      .then((data) => {
        if (abort.signal.aborted) return;
        setState({ query, version, data });
        setDrafts({ account: data.account, summary: mailboxDraftSummary(draftPrefix(adminId, data.account), draftCache) });
      })
      .catch((cause) => {
        if (!abort.signal.aborted) setState((previous) => ({
          query, version, error: messageFor(cause), data: previous?.query === query ? previous.data : undefined,
        }));
      });
    return () => abort.abort();
  }, [adminId, draftCache, query, version]);

  useEffect(() => {
    const settingsChanged = () => {
      setVersion((v) => v + 1);
      setMoreSync(false);
      setAutoError("");
      setLastChecked(null);
      lastAttempt.current = 0;
      readOnOpen.current = null;
      setRetainedUnread(null);
      setSelection(null);
      setNotice(null);
    };
    window.addEventListener("mailbox-settings-changed", settingsChanged);
    return () => window.removeEventListener("mailbox-settings-changed", settingsChanged);
  }, []);

  const list = state?.query === query ? state.data : undefined;
  const error = state?.query === query && state.version === version ? state.error : undefined;
  const loading = state?.query !== query || state.version !== version;
  const config = state?.data;
  const account = config?.account;
  const draftSummary = drafts && drafts.account === account ? drafts.summary : undefined;
  const selectedRow = list?.items.find((item) => item.threadKey === selection?.threadKey);
  const selectionUnread = (loading ? selection?.unread : selectedRow?.unread ?? selection?.unread) ?? false;
  const keepOpenedUnread = filters.folder === "unread" && retainedUnread && retainedUnread.threadKey === selection?.threadKey && !selectedRow;
  const visibleRows = keepOpenedUnread ? [{ ...retainedUnread, unread: selectionUnread }, ...(list?.items ?? [])] : list?.items ?? [];

  function refreshDrafts() {
    if (account) setDrafts({ account, summary: mailboxDraftSummary(draftPrefix(adminId, account), draftCache) });
  }

  function resumeDraft(entry: MailboxDraftEntry) {
    setCompose({ ...entry.seed, resumeKey: entry.storageKey });
  }

  function clearSelection() {
    readOnOpen.current = null;
    setSelection(null);
    setRetainedUnread(null);
  }

  function searchFor(value: string) {
    setFilters((previous) => ({ ...previous, page: 1, q: value.trim() }));
    clearSelection();
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    searchFor(search);
  }

  const mark = useCallback(async (key: string, isRead: boolean) => {
    if (readAllGuard.current || readRequests.current.has(key)) return;
    if (readOnOpen.current === key) readOnOpen.current = null;
    readRequests.current.add(key);
    setMarking(new Set(readRequests.current));
    try {
      await mailboxRequest("/read", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ threadKey: key, isRead }),
      });
      setSelection((current) => current?.threadKey === key ? { ...current, unread: !isRead } : current);
      setVersion((v) => v + 1);
    } catch (cause) { setNotice({ text: messageFor(cause), error: true }); }
    finally {
      readRequests.current.delete(key);
      setMarking(new Set(readRequests.current));
    }
  }, []);

  const markOpened = useCallback((key: string) => {
    if (readOnOpen.current !== key) return;
    readOnOpen.current = null;
    void mark(key, true);
  }, [mark]);

  async function markAllRead() {
    if (readAllGuard.current || readRequests.current.size) return;
    readAllGuard.current = true;
    setMarkingAll(true);
    setReadAllError("");
    try {
      await mailboxRequest("/read", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ markAllRead: true }),
      });
      readOnOpen.current = null;
      setRetainedUnread(null);
      setSelection((selected) => selected && { ...selected, unread: false });
      setVersion((v) => v + 1);
      setNotice({ text: "已将所有未读会话标为已读。" });
      readAllDialog.current?.close();
    } catch (cause) {
      setReadAllError(messageFor(cause));
    } finally {
      readAllGuard.current = false;
      setMarkingAll(false);
    }
  }

  function open(row: MailboxRow, button: HTMLButtonElement) {
    selectedButton.current = button;
    if (selection?.threadKey !== row.threadKey) readOnOpen.current = row.unread && filters.folder !== "sent" ? row.threadKey : null;
    setSelection({ threadKey: row.threadKey, unread: row.unread, knownIncoming: row.hasInbound, focusRevision: readerVersion,
      targetId: filters.folder === "sent" ? row.id : undefined });
    setRetainedUnread(filters.folder === "unread" ? row : null);
  }

  function back() {
    clearSelection();
    requestAnimationFrame(() => {
      const target = selectedButton.current?.isConnected ? selectedButton.current : searchRef.current;
      target?.focus();
    });
  }

  const sync = useCallback(async (automatic = false) => {
    if (syncGuard.current) return;
    syncGuard.current = true;
    lastAttempt.current = Date.now();
    setSyncing(true);
    if (!automatic) setNotice(null);
    let imported = 0;
    let result: SyncResult | undefined;
    try {
      for (let batch = 0; batch < (automatic ? 1 : 3); batch++) {
        result = await mailboxRequest<SyncResult>("/sync", { method: "POST" });
        imported += result.imported;
        setMoreSync(result.hasMore);
        if (!result.hasMore || result.warning) break;
      }
      setAutoError("");
      setLastChecked(new Date().toISOString());
      const outcome = imported ? `本批新增 ${imported} 封邮件。` : "本批没有新邮件。";
      const warning = result?.warning ? mailboxMessage(result.warning) : "";
      if (!automatic) {
        setNotice({ text: [outcome, warning, result?.hasMore && "可继续同步下一批邮件。"].filter(Boolean).join(""), error: Boolean(warning) });
      } else if (warning) {
        setNotice((current) => current ?? { text: warning, error: true });
      }
    } catch (cause) {
      const text = `${imported > 0 ? `连接中断前已导入 ${imported} 封邮件。` : ""}${messageFor(cause)}`;
      setAutoError(text);
    } finally {
      syncGuard.current = false;
      setSyncing(false);
      if (!automatic || result) setVersion((v) => v + 1);
      if (!automatic) setReaderVersion((v) => v + 1);
    }
  }, []);

  const canSync = config?.canSync;
  const syncedAt = config?.lastSync;
  useEffect(() => {
    if (!canSync || autoError) return;
    const check = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      const recent = Math.max(lastAttempt.current, Date.parse(syncedAt || "") || 0);
      if (Date.now() - recent >= autoSyncPeriod) void sync(true);
    };
    const initialCheck = window.setTimeout(check, 0);
    const timer = window.setInterval(check, autoSyncPeriod);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      window.clearTimeout(initialCheck);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [canSync, syncedAt, autoError, sync]);

  function afterSend(result: SendResult) {
    setCompose(null);
    setSearch("");
    readOnOpen.current = null;
    setRetainedUnread(null);
    setFilters({ folder: "sent", page: 1, q: "" });
    setSelection({ threadKey: result.threadKey, unread: false, targetId: result.id });
    setVersion((v) => v + 1);
    setReaderVersion((v) => v + 1);
    if (result.rejectedAddresses?.length) {
      setNotice({ text: `发信服务器已接受部分收件人。被拒绝的地址：${result.rejectedAddresses.join("、")}。`, error: true });
    } else {
      setNotice({ text: "发信服务器已接受邮件。" });
    }
  }

  const draftKey = compose && account ? compose.resumeKey ?? draftPrefix(adminId, account) + [
    compose.replyToId || compose.inquiryId || `new:${compose.to}:${compose.subject}`, compose.cc ? "reply-all" : "direct",
  ].map(encodeURIComponent).join(":") : "";
  const lastSync = lastChecked || config?.lastSync;
  return (
    <div className={styles.workspace} lang="zh-CN">
      <header className={styles.header}>
        <div className={styles.headerTitle}>
          <span className={styles.headerIcon}><MailOpen size={24} strokeWidth={1.65} aria-hidden="true" /></span>
          <div>
            <h1>企业邮箱</h1>
            <p className={styles.identity}>{config?.senderAddress || config?.account || "业务邮件"}</p>
          </div>
        </div>
        <div className={styles.headerActions}>
          {settings}
          <button type="button" className={styles.headerButton} disabled={syncing || !canSync} onClick={() => void sync()}
            title={canSync && !autoError ? "打开此页面时每 2 分钟自动检查一次" : undefined}>
            <RefreshCw size={15} className={syncing ? styles.spin : undefined} aria-hidden="true" />
            {syncing ? "同步中…" : moreSync ? "继续同步" : "同步邮件"}
          </button>
          <button type="button" className={styles.headerCompose} disabled={!config} onClick={() => {
            if (draftSummary?.newDraft) resumeDraft(draftSummary.newDraft);
            else setCompose({ to: "", subject: "" });
          }}>
            <SquarePen size={16} aria-hidden="true" /> {draftSummary?.newDraft?.state === "pending" ? "查看发送状态" : draftSummary?.newDraft ? "继续写信" : "写邮件"}
          </button>
        </div>
      </header>
      {config && (!config.canSync || !config.canSend) && <details className={styles.setup}>
        <summary>{!config.canSync && !config.canSend ? "收信和发信服务尚未配置" : !config.canSync ? "收信同步尚未配置" : "发信服务尚未配置"}</summary>
        <p>请打开「邮箱连接」，填写邮箱服务商的 {!config.canSync && !config.canSend ? "IMAP 和 SMTP" : !config.canSync ? "IMAP" : "SMTP"} 登录信息。</p>
      </details>}
      {notice && <p className={notice.error ? styles.alert : styles.notice} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
      {autoError && <p className={styles.alert} role="alert">{autoError}自动检查已暂停。请点击「同步邮件」恢复。</p>}
      {error && <div className={styles.alert} role="alert">{error}{" "}
        <button className={styles.quiet} onClick={() => setVersion((v) => v + 1)}>{filters.folder === "sent" ? "重新加载发送记录" : "重新加载列表"}</button>
      </div>}
      <div className={styles.surface}>
        <nav className={styles.folderBar} aria-label="邮件管理视图">
          {folders.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={filters.folder === id}
            onClick={() => { setFilters({ ...filters, folder: id, page: 1 }); clearSelection(); }}>
            <Icon size={15} aria-hidden="true" /> {label}
            {id === "unread" && !!config?.unread && <span className={styles.unreadCount}>{config.unread}</span>}
          </button>)}
          {filters.folder !== "sent" && !!config?.unread && <button type="button" className={styles.bulkRead}
            aria-label="全部标为已读" title="全部标为已读" disabled={markingAll || marking.size > 0}
            onClick={() => { setReadAllError(""); readAllDialog.current?.showModal(); }}>
            <CheckCheck size={16} aria-hidden="true" /><span>全部标为已读</span>
          </button>}
          {lastSync && <span className={styles.syncTime} title={`${mailDate(lastSync, true)}（北京时间）`}>
            <Clock3 size={14} aria-hidden="true" /> 最近同步 <time dateTime={lastSync}>{mailDate(lastSync)}</time>
          </span>}
        </nav>
        <div className={styles.split} data-reading={Boolean(selection)}>
          <section className={styles.list} aria-label="邮件会话列表">
            <div className={styles.listTools}>
              <form className={styles.search} role="search" aria-label="搜索邮件会话" onSubmit={submitSearch}>
                <button className={styles.icon} aria-label="搜索会话" type="submit"><Search size={16} aria-hidden="true" /></button>
                <input ref={searchRef} aria-label="搜索主题、联系人或正文" placeholder="搜索主题、联系人或正文" type="search"
                  value={search} maxLength={200} onChange={(event) => setSearch(event.target.value)} />
                {(search || filters.q) && <button type="button" className={styles.icon} aria-label="清空搜索"
                  onClick={() => { setSearch(""); searchFor(""); searchRef.current?.focus(); }}><X size={14} aria-hidden="true" /></button>}
              </form>
              <button type="button" className={styles.icon} aria-label="刷新列表" title="刷新列表"
                disabled={loading} onClick={() => { setVersion((v) => v + 1); setReaderVersion((v) => v + 1); }}>
                <RefreshCw size={15} className={loading ? styles.spin : undefined} aria-hidden="true" />
              </button>
            </div>
            <div className={styles.listViewport} aria-busy={loading}>
              <ul>
                {visibleRows.map((item) => <ConversationRow key={item.threadKey} item={item} sentView={filters.folder === "sent"}
                  draft={draftSummary?.threads.get(item.threadKey)} selected={selection?.threadKey === item.threadKey}
                  marking={markingAll || marking.has(item.threadKey)}
                  onOpen={open} onMark={filters.folder !== "sent" ? mark : undefined} />)}
              </ul>
              {!list && loading && <div className={styles.empty} role="status"><LoaderCircle size={22} className={styles.spin} aria-hidden="true" />
                {filters.folder === "sent" ? "正在加载发送记录…" : "正在加载会话…"}</div>}
              {list && !visibleRows.length && <div className={styles.empty}>
                <span className={styles.emptyIcon}>{filters.folder === "unread" ? <MailOpen size={21} aria-hidden="true" /> : <Inbox size={21} aria-hidden="true" />}</span>
                <strong>{filters.q ? "没有找到匹配的会话" : filters.folder === "unread" ? "暂无未读会话" : filters.folder === "sent" ? "暂无发送记录" : "暂无邮件会话"}</strong>
                {filters.q ? <button type="button" className={styles.quiet} onClick={() => { setSearch(""); searchFor(""); searchRef.current?.focus(); }}>清除搜索条件</button>
                  : <p>{filters.folder === "sent" ? "已发送的邮件将显示在这里。" : filters.folder === "unread" ? "收到的新邮件将显示在这里。" :
                    config?.canSync ? "同步邮件后，会话将显示在这里。" : "请打开「邮箱连接」配置收信。"}</p>}
              </div>}
            </div>
            {list && <nav className={styles.pagination} aria-label="会话分页">
              <span>{list.total} 个会话{list.pages > 1 && ` · ${list.page} / ${list.pages} 页`}</span>
              <div className={styles.row}>
                <button type="button" className={styles.icon} aria-label="上一页" disabled={list.page <= 1}
                  onClick={() => { setFilters({ ...filters, page: list.page - 1 }); clearSelection(); }}><ChevronLeft size={17} /></button>
                <button type="button" className={styles.icon} aria-label="下一页" disabled={list.page >= list.pages}
                  onClick={() => { setFilters({ ...filters, page: list.page + 1 }); clearSelection(); }}><ChevronRight size={17} /></button>
              </div>
            </nav>}
          </section>
          {selection ? <Conversation key={`${selection.threadKey}:${selection.targetId ?? ""}:${readerVersion}`} threadKey={selection.threadKey} ownAddresses={[config?.account || "", config?.senderAddress || ""]} unread={selectionUnread}
            targetId={selection.targetId}
            focusOnOpen={selection.focusRevision === readerVersion} knownIncoming={selection.knownIncoming}
            marking={markingAll || marking.has(selection.threadKey)} onMark={() => void mark(selection.threadKey, selectionUnread)}
            draft={draftSummary?.threads.get(selection.threadKey)} legacyDrafts={draftSummary?.replies}
            onBack={back} onReply={(seed) => setCompose({ ...seed, threadKey: selection.threadKey })}
            onResume={resumeDraft} onLoaded={markOpened} />
            : <section className={styles.reader} aria-label="当前邮件会话">
              <div className={styles.empty}><span className={styles.readerIcon}><MailOpen size={38} strokeWidth={1.35} aria-hidden="true" /></span><strong>选择一段邮件会话</strong>
                <p>在这里阅读往来邮件、下载附件或回复客户。</p></div>
            </section>}
        </div>
      </div>
      <dialog className={`${styles.dialog} ${styles.confirmDialog}`} ref={readAllDialog} aria-labelledby="mail-read-all-title"
        onCancel={(event) => { if (markingAll) event.preventDefault(); }}>
        <h2 id="mail-read-all-title">全部标为已读</h2>
        <p>将企业邮箱中的所有未读会话标为已读。</p>
        {readAllError && <p className={styles.alert} role="alert">{readAllError}</p>}
        <div className={styles.confirmActions}>
          <button type="button" className={styles.quiet} disabled={markingAll} onClick={() => readAllDialog.current?.close()}>取消</button>
          <button type="button" className={styles.button} disabled={markingAll || marking.size > 0} onClick={() => void markAllRead()}>
            {markingAll ? "处理中…" : "确认标为已读"}
          </button>
        </div>
      </dialog>
      {compose && config && <ComposeDialog key={draftKey} seed={compose} storageKey={draftKey} cache={draftCache}
        canSend={config.canSend} senderAddress={config.senderAddress} onClose={() => setCompose(null)} onResult={afterSend} onDraftChange={refreshDrafts}
        onAttemptChange={(result) => {
          setVersion((v) => v + 1);
          if (selection?.threadKey === result.threadKey) setReaderVersion((v) => v + 1);
        }} />}
    </div>
  );
}

function ConversationRow({ item, selected, marking, sentView, draft, onOpen, onMark }: {
  item: MailboxRow;
  selected: boolean;
  marking: boolean;
  sentView: boolean;
  draft?: MailboxDraftEntry;
  onOpen: (item: MailboxRow, button: HTMLButtonElement) => void;
  onMark?: (key: string, isRead: boolean) => void;
}) {
  const initials = contactInitials(item.contact);
  const waiting = item.hasInbound && item.activityDirection === "INBOUND";
  const replied = item.hasInbound && item.activityDirection === "OUTBOUND";
  const Direction = item.siteInquiry ? Globe2 : waiting ? ArrowDownLeft : ArrowUpRight;
  const workflow = item.siteInquiry ? "网站询盘" : waiting ? "待回复" : replied ? "已回复" : null;
  const showDelivery = item.deliveryStatus && (sentView || item.deliveryStatus !== "SENT" || item.partialAcceptance);
  const ReadIcon = item.unread ? MailOpen : Mail;
  const toggleLabel = item.unread ? "标为已读" : "标为未读";
  return <li className={styles.listItem}>
    <button type="button" className={styles.item} data-unread={item.unread} aria-current={selected}
      onClick={(event) => onOpen(item, event.currentTarget)}>
      <span className={styles.avatar}>
        <span aria-hidden="true">{item.siteInquiry ? <Globe2 size={16} /> : initials || <Mail size={16} />}</span>
        {item.unread && <span className={styles.unreadDot} aria-label="未读" role="img" />}
      </span>
      <span className={styles.itemContent}>
        <span className={styles.itemTop}><span className={styles.itemPerson} title={item.contact}>{item.contact || "未知联系人"}</span>
          <time dateTime={item.occurredAt} title={`${mailDate(item.occurredAt, true)}（北京时间）`}>{mailDate(item.occurredAt)}</time></span>
        <span className={styles.itemTitle}>
          <span className={styles.itemSubject} title={item.subject}>{item.subject || "（无主题）"}</span>
          {item.count > 1 && <span className={styles.count} aria-label={`${item.count} 封邮件`} title={`${item.count} 封邮件`}>{item.count}</span>}
        </span>
        {item.preview && <span className={styles.itemSnippet}>{item.preview}</span>}
        <span className={styles.itemMeta}>
          {workflow && (!sentView || item.siteInquiry) && <span className={styles.messageStatus} data-status={item.siteInquiry ? "inquiry" : waiting ? "waiting" : "replied"}>
            <Direction size={13} aria-hidden="true" />{workflow}
          </span>}
          {sentView && item.sendSource && !item.siteInquiry && <span className={styles.sourceBadge} data-source={item.sendSource}>{sendSourceLabel[item.sendSource]}</span>}
          {showDelivery && item.deliveryStatus && <span className={styles.deliveryBadge} data-status={item.partialAcceptance ? "partial" : item.deliveryStatus}>
            {deliveryLabel(item.deliveryStatus, item.partialAcceptance)}
          </span>}
          {draft && <span className={styles.draftBadge}>{draft.state === "pending" ? "发送状态待核对" : "草稿"}</span>}
          {item.hasAttachments && <span title="包含附件" aria-label="包含附件" role="img"><Paperclip size={13} aria-hidden="true" /></span>}
        </span>
      </span>
    </button>
    {onMark && <button type="button" className={`${styles.icon} ${styles.rowToggle}`} aria-label={toggleLabel} title={toggleLabel}
      disabled={marking} onClick={() => onMark(item.threadKey, item.unread)}><ReadIcon size={15} aria-hidden="true" /></button>}
  </li>;
}
